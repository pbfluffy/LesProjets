import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createListener, isListening } from '../src/speech.js'

// A fake SpeechRecognition the test drives by hand.
let instances = []
class FakeSR {
  constructor() { instances.push(this); this.started = false }
  start() { this.started = true }
  stop() { setTimeout(() => this.onend?.(), 5) }
  abort() { setTimeout(() => this.onend?.(), this.abortMs ?? 0) }
  say(...results) { // results: [[text, isFinal, ...alts]]
    const list = results.map(([t, isFinal, ...alts]) => Object.assign([{ transcript: t }, ...alts.map((a) => ({ transcript: a }))], { isFinal }))
    this.onresult?.({ resultIndex: 0, results: list })
  }
  close() { this.onend?.() }
  fail(error) { this.onerror?.({ error }); this.onend?.() }
}

const T = { startMs: 200, pauseMs: 60, maxMs: 1500, restarts: 2, closeMs: 50 }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
function run(timing = T) {
  instances = []
  const log = { partial: [], final: null, error: null, ended: 0 }
  const stop = createListener(FakeSR, timing, {
    onPartial: (t) => log.partial.push(t),
    onFinal: (a) => { log.final = a },
    onError: (c) => { log.error = c },
    onEnd: () => { log.ended++ },
  })
  return { log, stop, rec: () => instances[instances.length - 1] }
}

test('a pause in the middle does not end the attempt, and the whole phrase is graded', async () => {
  const { log, rec } = run()
  rec().say(['lundi mardi', true])
  await wait(30) // shorter than pauseMs
  rec().say(['lundi mardi', true], ['mercredi', true])
  await wait(150)
  assert.deepEqual(log.final, ['lundi mardi mercredi'])
  assert.equal(log.ended, 1)
  assert.equal(isListening(), false)
})

test('the browser closing the mic early is reopened and the text is kept', async () => {
  const { log, rec } = run()
  rec().say(['tu dis', false])
  rec().close() // iPhone ends at the first pause
  assert.equal(instances.length, 2)
  rec().say(['toujours la vérité', false])
  await wait(150)
  assert.deepEqual(log.final, ['tu dis toujours la vérité'])
})

test('one final result keeps its alternatives', async () => {
  const { log, rec } = run()
  rec().say(['on se parle tant tôt', true, 'on se parle tantôt'])
  await wait(150)
  assert.deepEqual(log.final, ['on se parle tant tôt', 'on se parle tantôt'])
})

test('silence gives no-speech after the start window', async () => {
  const { log, rec } = run()
  rec().fail('no-speech') // browser gives up early: reopened, still inside the window
  await wait(320)
  assert.equal(log.final, null)
  assert.equal(log.error, 'no-speech')
  assert.equal(log.ended, 1)
})

test('a blocked mic ends at once with its error', async () => {
  const { log, rec } = run()
  rec().fail('not-allowed')
  assert.equal(log.error, 'not-allowed')
  assert.equal(log.ended, 1)
  assert.equal(instances.length, 1)
})

test('tapping stop grades what was heard so far', async () => {
  const { log, stop, rec } = run({ ...T, pauseMs: 5000 })
  rec().say(['ma tuque', false])
  stop()
  await wait(30)
  assert.deepEqual(log.final, ['ma tuque'])
  assert.equal(log.ended, 1)
})

test('stop still finishes when the browser never sends onend', async () => {
  const { log, stop, rec } = run({ ...T, pauseMs: 5000 })
  rec().stop = () => {} // some iPhone versions
  rec().say(['rouge', false])
  stop()
  await wait(1300)
  assert.deepEqual(log.final, ['rouge'])
  assert.equal(log.ended, 1)
})

test('one-phrase mode (iPhone) is passed to the recognizer and still joins the phrase across reopens', async () => {
  const { log, rec } = run({ ...T, continuous: false })
  assert.equal(rec().continuous, false)
  rec().say(['un deux', true]); rec().close() // iPhone ends after each phrase
  await wait(20)
  assert.equal(instances.length, 2)
  rec().say(['trois', true])
  await wait(150)
  assert.deepEqual(log.final, ['un deux trois'])
})

test('a reopened session that is refused grades what was heard instead of "mic blocked"', async () => {
  const { log, rec } = run()
  rec().say(['bonjour', true]); rec().close()
  await wait(10)
  rec().fail('not-allowed')
  await wait(20)
  assert.deepEqual(log.final, ['bonjour'])
  assert.equal(log.error, null)
})

test('"didn\'t hear" comes with a trace of recognizer events', async () => {
  instances = []
  let got = null
  createListener(FakeSR, { ...T, restarts: 0 }, { onPartial() {}, onFinal() {}, onError: (c, t) => { got = [c, t] }, onEnd() {} })
  instances[0].onaudiostart(); instances[0].close()
  await wait(10)
  assert.deepEqual(got, ['no-speech', 'start audio end'])
})

test('a new attempt waits until the previous recognizer has closed (iPhone second tap)', async () => {
  const first = run()
  first.rec().abortMs = 40 // slow to let go of the mic
  first.rec().onerror({ error: 'network' }) // ends the attempt while it still runs
  assert.equal(first.log.error, 'network')
  const second = run()
  assert.equal(instances.length, 0, 'not started while the first is closing')
  await wait(60)
  assert.equal(instances.length, 1)
  second.rec().say(['encore', true])
  await wait(150)
  assert.deepEqual(second.log.final, ['encore'])
})

test('a reused recognizer that is still busy is retried, not given up on', async () => {
  let calls = 0
  class Busy extends FakeSR { start() { if (++calls < 3) throw new Error('InvalidStateError'); super.start() } }
  instances = []
  let final = null
  createListener(Busy, { ...T, closeMs: 1000 }, { onPartial() {}, onFinal: (a) => { final = a }, onError() {}, onEnd() {} })
  await wait(600)
  assert.equal(calls, 3)
  instances[instances.length - 1].say(['oui', true])
  await wait(150)
  assert.deepEqual(final, ['oui'])
})

test('a recognizer that already ended is never aborted or stopped again', async () => {
  let calls = 0
  class Count extends FakeSR { abort() { calls++; super.abort() } stop() { calls++; super.stop() } }
  instances = []
  let final = null
  createListener(Count, { ...T, restarts: 0 }, { onPartial() {}, onFinal: (a) => { final = a }, onError() {}, onEnd() {} })
  instances[0].say(['salut', true])
  instances[0].close() // the browser ends it by itself
  await wait(20)
  assert.deepEqual(final, ['salut'])
  assert.equal(calls, 0)
})
