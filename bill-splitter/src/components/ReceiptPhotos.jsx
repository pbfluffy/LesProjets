import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../LangContext'
import { loadPhotos } from '../receiptPhotos'
import { cleanReceipt } from '../cleanReceipt'
import { loadSharedPhotos } from '../share'
import styles from './ReceiptPhotos.module.css'

// Full-screen look at a receipt. Opens on a clearer copy when one can be made; the photo as taken is one tap away, so
// anyone can check that nothing was changed. Tap to zoom in, then scroll around.
export function ReceiptViewer({ src, onClose, onRemove }) {
  const { t } = useLang()
  const [zoomed, setZoomed] = useState(false)
  const [clear, setClear] = useState(undefined) // undefined: still working, null: only the photo itself
  const [original, setOriginal] = useState(false)
  useEffect(() => {
    let live = true
    // A short pause lets the viewer appear before the work, which briefly blocks the phone.
    const timer = setTimeout(() => {
      cleanReceipt(src).catch(() => null).then((c) => { if (live) setClear(c) })
    }, 60)
    return () => { live = false; clearTimeout(timer) }
  }, [src])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  // A portal, because the scan dialog slides in with a transform and would trap position: fixed inside it.
  return createPortal(
    <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={t.receiptPhoto}>
      <div className={styles.viewerBar}>
        <span className={styles.viewerHint}>{zoomed ? t.receiptPhotoZoomOut : t.receiptPhotoZoomIn}</span>
        {onRemove && (
          <button type="button" className={styles.viewerBtn} onClick={() => { if (confirm(t.receiptPhotoRemoveConfirm)) onRemove() }}>
            {t.receiptPhotoRemove}
          </button>
        )}
        <button type="button" className={styles.viewerBtn} onClick={onClose} autoFocus>{t.close}</button>
      </div>
      <div className={styles.viewerBody}>
        {clear !== undefined && <img
          src={clear && !original ? clear : src}
          alt={t.receiptPhoto}
          className={zoomed ? styles.imgZoomed : styles.imgFit}
          onClick={() => setZoomed((z) => !z)}
        />}
      </div>
      {clear && (
        <div className={styles.viewerSwitch} role="group" aria-label={t.receiptPhoto}>
          <button type="button" className={styles.viewerTab} aria-pressed={!original} onClick={() => setOriginal(false)}>{t.receiptPhotoClear}</button>
          <button type="button" className={styles.viewerTab} aria-pressed={original} onClick={() => setOriginal(true)}>{t.receiptPhotoOriginal}</button>
        </div>
      )}
    </div>,
    document.body,
  )
}

// One row with a small picture. Used in the scan dialogs and on the bill.
export function ReceiptThumb({ src, onRemove }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={styles.thumbRow} onClick={() => setOpen(true)}>
        <img src={src} alt="" className={styles.thumb} />
        <span className={styles.thumbText}>
          <span className={styles.thumbTitle}>{t.receiptPhoto}</span>
          <span className={styles.thumbSub}>{t.receiptPhotoTap}</span>
        </span>
        <span className={styles.thumbChevron} aria-hidden="true">›</span>
      </button>
      {open && (
        <ReceiptViewer
          src={src}
          onClose={() => setOpen(false)}
          onRemove={onRemove ? () => { setOpen(false); onRemove() } : undefined}
        />
      )}
    </>
  )
}

// On a bill opened from a short link, when its owner included the photo.
export function SharedReceiptPhotos({ shortId, count }) {
  const { t } = useLang()
  const [photos, setPhotos] = useState(null)
  useEffect(() => {
    let live = true
    loadSharedPhotos(shortId, count)
      .catch(() => [])
      .then((p) => { if (live) setPhotos(p) })
    return () => { live = false }
  }, [shortId, count])
  if (photos === null) return null
  if (photos.length === 0) return <p className={styles.note}>{t.receiptPhotoMissing}</p>
  return (
    <div className={styles.list}>
      {photos.map((p) => <ReceiptThumb key={p.id} src={p.src} />)}
    </div>
  )
}

export default function ReceiptPhotos({ ids, onRemove }) {
  const [photos, setPhotos] = useState([])
  const key = ids.join()
  useEffect(() => {
    let live = true
    loadPhotos(key ? key.split(',') : []).then((p) => { if (live) setPhotos(p) })
    return () => { live = false }
  }, [key])
  // Ids whose photo isn't on this device (the bill was scanned on another one) simply show nothing.
  if (photos.length === 0) return null
  return (
    <div className={styles.list}>
      {photos.map((p) => <ReceiptThumb key={p.id} src={p.src} onRemove={() => onRemove(p.id)} />)}
    </div>
  )
}
