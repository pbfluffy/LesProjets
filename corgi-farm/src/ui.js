// HUD, menus and toasts: plain DOM over the canvas. Game rules stay in
// state.js; this file only shows state and calls back into main.js.
import * as S from './state.js'
import { t, nameOf, getLang, setLang } from './i18n.js'
import { buildLabel } from '../../shared/appVersion.js'

const $ = (id) => document.getElementById(id)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const WEATHER_ICON = { sunny: '☀️', cloudy: '⛅', rain: '🌧️' }

export function createUI(game) {
  const icons = game.icons
  const img = (k, cls = '') => `<img class="ic ${cls}" src="${icons[k] || ''}" alt="">`
  let open = null // name of the open sheet
  let resolveSheet = null
  let shopTab = 'seeds'

  // ---- HUD ----
  function hud() {
    const s = game.state
    const L = t()
    $('hudDay').textContent = `${L.day} ${s.day}`
    $('hudClock').textContent = S.formatClock(s.time)
    const night = s.time >= 19.5 * 60 || s.time < 5 * 60
    $('hudWeather').textContent = night && s.weather === 'sunny' ? '🌙' : WEATHER_ICON[s.weather]
    $('hudWeather').title = L.weather[s.weather]
    $('hudGold').textContent = s.gold.toLocaleString()
    const e = s.energy / S.MAX_ENERGY
    $('hudEnergy').style.width = `${e * 100}%`
    $('hudEnergy').className = e < 0.2 ? 'low' : e < 0.5 ? 'mid' : ''
    $('clockPanel').classList.toggle('late', s.time >= 24 * 60)
    hotbar()
  }

  let hotbarKey = ''
  function hotbar() {
    const s = game.state
    const key = [game.tool, game.seed, s.water, s.seeds[game.seed], getLang()].join('|')
    if (key === hotbarKey) return
    hotbarKey = key
    const L = t()
    const btn = (id, n, icon, label, extra = '') =>
      `<button class="tool ${game.tool === id ? 'on' : ''}" data-tool="${id}" title="${esc(label)}">${icon}<span class="key">${n}</span>${extra}<span class="tl">${esc(label)}</span></button>`
    $('hotbar').innerHTML =
      btn('hoe', 1, img('hoe'), L.tools.hoe) +
      btn('can', 2, img('can'), L.tools.can, `<span class="meter"><i style="width:${(s.water / S.CAN_MAX) * 100}%"></i></span>`) +
      btn('seeds', 3, img(game.seed), nameOf(game.seed), `<span class="count">${s.seeds[game.seed] || 0}</span>`)
  }
  $('hotbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]')
    if (!b) return
    if (b.dataset.tool === 'seeds' && game.tool === 'seeds') return seedPicker()
    game.setTool(b.dataset.tool)
  })

  function prompt(text, kind = '') {
    const el = $('prompt')
    if (!text) {
      el.classList.remove('show')
      return
    }
    el.innerHTML = text
    el.className = `prompt show ${kind}`
  }

  function toast(msg, kind = '') {
    const el = document.createElement('div')
    el.className = `toast ${kind}`
    el.innerHTML = msg
    $('toasts').appendChild(el)
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove()
    setTimeout(() => el.classList.add('out'), 2200)
    setTimeout(() => el.remove(), 2700)
  }

  // ---- sheets (modal panels) ----
  function sheet(name, html, { dismiss = true } = {}) {
    open = name
    $('sheet').innerHTML = html
    $('modal').hidden = false
    $('modal').dataset.dismiss = dismiss ? '1' : ''
    requestAnimationFrame(() => $('modal').classList.add('show'))
    return new Promise((res) => (resolveSheet = res))
  }
  function close(value) {
    if (!open) return
    open = null
    $('modal').classList.remove('show')
    $('modal').hidden = true
    const r = resolveSheet
    resolveSheet = null
    r && r(value)
  }
  $('modal').addEventListener('click', (e) => {
    if (e.target === $('modal') && $('modal').dataset.dismiss) close(null)
    const b = e.target.closest('[data-close]')
    if (b) close(b.dataset.close || null)
  })
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && open && $('modal').dataset.dismiss) close(null)
  })

  const head = (title, icon = '') => `<header>${icon}<h2>${esc(title)}</h2><button class="x" data-close aria-label="close">✕</button></header>`

  // ---- shop ----
  function shopHtml() {
    const s = game.state
    const L = t()
    const tabs = ['seeds', 'animals', 'supplies']
      .map((k) => `<button class="tab ${shopTab === k ? 'on' : ''}" data-tab="${k}">${esc({ seeds: L.shopSeeds, animals: L.shopAnimals, supplies: L.shopSupplies }[k])}</button>`)
      .join('')
    let rows = ''
    if (shopTab === 'seeds') {
      for (const c of S.CROP_IDS) {
        const d = S.CROPS[c]
        rows += row(c, nameOf(c), `${d.days} ${L.days}${d.regrow ? ` · ${L.regrows} ${d.regrow}` : ''} · ${L.sells} ${d.sell} G · ${L.owned} ${s.seeds[c] || 0}`, d.seed, `seed:${c}`, true)
      }
    } else if (shopTab === 'animals') {
      const count = (k) => s.animals.filter((a) => a.kind === k).length
      for (const k of S.ANIMAL_IDS) {
        const d = S.ANIMALS[k]
        rows += row(k, nameOf(k), `${L.productNote(nameOf(d.product), d.every)} · ${S.PRODUCTS[d.product]} G · ${L.owned} ${count(k)}`, d.price, `animal:${k}`, false)
      }
      rows += `<p class="note">${s.animals.length}/${S.MAX_ANIMALS}</p>`
    } else {
      rows += row('fodder', nameOf('fodder'), `${L.fodderNote} · ${L.owned} ${s.fodder}`, S.FODDER_PRICE, 'fodder', true)
    }
    return `${head(L.shop, '<span class="hi">🏪</span>')}<div class="goldline"><b>${s.gold.toLocaleString()} G</b></div><nav class="tabs">${tabs}</nav><div class="rows">${rows}</div>`
  }
  function row(icon, name, sub, price, buyKey, five) {
    const g = game.state.gold
    return `<div class="row">${img(icon)}<div class="info"><b>${esc(name)}</b><small>${esc(sub)}</small></div>
      <div class="buy"><button class="btn" data-buy="${buyKey}" data-n="1" ${g < price ? 'disabled' : ''}>${price} G</button>
      ${five ? `<button class="btn ghost" data-buy="${buyKey}" data-n="5" ${g < price * 5 ? 'disabled' : ''}>${t().buy5}</button>` : ''}</div></div>`
  }
  function openShop() {
    const p = sheet('shop', shopHtml())
    return p
  }
  $('sheet').addEventListener('click', (e) => {
    if (open !== 'shop') return
    const tab = e.target.closest('[data-tab]')
    if (tab) {
      shopTab = tab.dataset.tab
      $('sheet').innerHTML = shopHtml()
      return
    }
    const b = e.target.closest('[data-buy]')
    if (!b) return
    game.buy(b.dataset.buy, Number(b.dataset.n))
    const scroll = $('sheet').querySelector('.rows')?.scrollTop || 0
    $('sheet').innerHTML = shopHtml()
    const rowsEl = $('sheet').querySelector('.rows')
    if (rowsEl) rowsEl.scrollTop = scroll
  })

  // ---- bag ----
  function openBag() {
    const s = game.state
    const L = t()
    const items = Object.entries(s.items).filter(([, n]) => n > 0)
    const total = items.reduce((a, [k, n]) => a + n * S.sellPrice(k), 0)
    const grid = items.length
      ? `<div class="grid">${items.map(([k, n]) => `<div class="cell">${img(k)}<b>${n}</b><small>${esc(nameOf(k))}</small></div>`).join('')}</div><p class="note">${L.value}: <b>${total} G</b></p>`
      : `<p class="note">${L.bagEmpty}</p>`
    const seeds = S.CROP_IDS.filter((c) => s.seeds[c] > 0)
    const seedGrid = `<div class="grid">${seeds.map((c) => `<div class="cell seed">${img(c)}<b>${s.seeds[c]}</b><small>${esc(nameOf(c))}</small></div>`).join('')}<div class="cell">${img('fodder')}<b>${s.fodder}</b><small>${esc(nameOf('fodder'))}</small></div></div>`
    return sheet('bag', `${head(L.bag, '<span class="hi">🎒</span>')}${grid}<h3>${L.seedsTitle}</h3>${seedGrid}`)
  }

  function seedPicker() {
    const s = game.state
    const L = t()
    const cells = S.CROP_IDS.map(
      (c) => `<button class="cell pick ${c === game.seed ? 'on' : ''} ${s.seeds[c] ? '' : 'empty'}" data-close="${c}">${img(c)}<b>${s.seeds[c] || 0}</b><small>${esc(nameOf(c))}</small></button>`,
    ).join('')
    return sheet('seeds', `${head(L.seedsTitle)}<div class="grid">${cells}</div>`).then((c) => {
      if (c && S.CROPS[c]) {
        game.seed = c
        game.setTool('seeds')
      }
    })
  }

  function confirm(q, yes, no) {
    return sheet('confirm', `<div class="center"><p class="q">${esc(q)}</p><div class="btns"><button class="btn ghost" data-close="no">${esc(no)}</button><button class="btn" data-close="yes">${esc(yes)}</button></div></div>`).then((v) => v === 'yes')
  }

  function morning(sum) {
    const L = t()
    const lines = []
    if (sum.passedOut) lines.push(`<li class="warn">😵 ${esc(L.passedOut)}</li>`)
    if (sum.earned) {
      const list = Object.entries(sum.shipped).map(([k, n]) => `<span class="chip">${img(k)}×${n}</span>`).join('')
      lines.push(`<li class="earn"><div>${esc(L.earned)}: <b>+${sum.earned.toLocaleString()} G</b></div><div class="chips">${list}</div></li>`)
    }
    if (sum.grown) lines.push(`<li>🌱 ${esc(L.grown(sum.grown))}</li>`)
    if (sum.fed) lines.push(`<li>🌾 ${esc(L.fed(sum.fed))}</li>`)
    if (sum.products) lines.push(`<li>🥚 ${esc(L.produced(sum.products))}</li>`)
    if (sum.hungry) lines.push(`<li class="warn">⚠️ ${esc(L.hungry(sum.hungry))}</li>`)
    const s = game.state
    return sheet(
      'morning',
      `<div class="center morning"><div class="sunrise">${WEATHER_ICON[s.weather]}</div><h2>${esc(L.morning(s.day))}</h2>
       <p class="sub">${esc(L.weather[s.weather])} · ${esc(L.tomorrow)}: ${WEATHER_ICON[s.tomorrow]}</p>
       <ul class="report">${lines.join('')}</ul><button class="btn wide" data-close="ok">OK</button></div>`,
      { dismiss: true },
    )
  }

  function howHtml() {
    return `<ul class="how">${t().howLines.map((l) => `<li>${l}</li>`).join('')}</ul>`
  }

  function intro(hasSave) {
    const L = t()
    const s = game.state
    const btns = hasSave
      ? `<button class="btn ghost" data-close="new">${esc(L.newGame)}</button><button class="btn" data-close="continue">${esc(L.continue)}</button>`
      : `<button class="btn wide" data-close="continue">${esc(L.start)}</button>`
    return sheet(
      'intro',
      `<div class="center intro"><div class="logo">${img('corgi', 'big')}</div><h1>${esc(L.title)}</h1><p class="sub">${esc(L.tagline)}</p>
       ${hasSave ? `<p class="stats">${esc(L.stats(s.day, s.earned))}</p>` : ''}
       <details ${hasSave ? '' : 'open'}><summary>${esc(L.howTo)}</summary>${howHtml()}</details>
       <div class="btns">${btns}</div><button class="link" data-close="lang">${esc(L.language)}</button></div>`,
      { dismiss: false },
    )
  }

  function settings() {
    const L = t()
    const q = game.quality
    return sheet(
      'settings',
      `${head(L.settings, '<span class="hi">⚙️</span>')}
       <div class="setrow"><span>${esc(L.quality)}</span><div class="seg"><button class="${q === 'high' ? 'on' : ''}" data-close="q:high">${esc(L.qHigh)}</button><button class="${q === 'low' ? 'on' : ''}" data-close="q:low">${esc(L.qLow)}</button></div></div>
       <p class="note">${esc(L.reloadNote)}</p>
       <div class="setrow"><span>Language / ภาษา</span><button class="btn ghost" data-close="lang">${esc(L.language)}</button></div>
       <details><summary>${esc(L.howTo)}</summary>${howHtml()}</details>
       <div class="setrow"><button class="btn danger" data-close="new">${esc(L.newGame)}</button><small class="ver">${esc(L.version)} ${esc(buildLabel())}</small></div>`,
    )
  }

  function toggleLang() {
    setLang(getLang() === 'th' ? 'en' : 'th')
    document.documentElement.lang = getLang()
    hotbarKey = ''
    hud()
  }

  $('btnBag').addEventListener('click', () => !open && openBag())
  $('btnSettings').addEventListener('click', () => !open && game.openSettings())

  return { hud, prompt, toast, openShop, openBag, seedPicker, confirm, morning, intro, settings, toggleLang, close, isOpen: () => !!open }
}
