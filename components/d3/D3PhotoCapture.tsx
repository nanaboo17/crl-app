'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Check, RefreshCw, UploadCloud, X } from 'lucide-react'
import { useD3Translation } from '@/components/d3/useD3Translation'

type Props = {
  label: string
  customerId: string
  gps: string
  disabled?: boolean
  onPhoto: (file: File) => void
}

/**
 * Match the suspended CRL visit photo evidence: stamp the actual image pixels
 * with latitude, longitude, WIB photo timestamp, and customer ID.
 * The stamp is applied to camera AND uploaded photos before they are confirmed.
 */
async function stampEvidence(file: File, gps: string, customerId: string, capturedAt: Date): Promise<File> {
  const parts = gps.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/)
  if (!parts || !Number.isFinite(Number(parts[1])) || !Number.isFinite(Number(parts[2]))) {
    throw new Error('Capture valid GPS coordinates before taking an evidence photo.')
  }
  const latitude = Number(parts[1])
  const longitude = Number(parts[2])
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new Error('GPS coordinates are invalid. Please recapture your location.')
  }
  let bitmap: ImageBitmap | null = null
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Unable to process the photo.')
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const shortSide = Math.min(canvas.width, canvas.height)
    const fontSize = Math.max(14, Math.min(44, Math.round(shortSide * 0.025)))
    const padding = Math.max(12, Math.round(shortSide * 0.018))
    const lineHeight = Math.round(fontSize * 1.4)
    const timestamp = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(capturedAt)
    const lines = [
      'Lat: ' + latitude.toFixed(7),
      'Lng: ' + longitude.toFixed(7),
      'Foto: ' + timestamp + ' WIB',
      'Customer ID: ' + customerId,
    ]
    const overlayHeight = lineHeight * lines.length + padding * 2
    const top = Math.max(0, canvas.height - overlayHeight)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)'
    ctx.fillRect(0, top, canvas.width, overlayHeight)
    ctx.fillStyle = '#ffffff'
    ctx.font = '600 ' + fontSize + 'px Arial, sans-serif'
    ctx.textBaseline = 'top'
    lines.forEach((line, i) => {
      ctx.fillText(line, padding, top + padding + lineHeight * i, canvas.width - 2 * padding)
    })

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error('Unable to stamp the photo.')), 'image/jpeg', 0.84)
    })
    return new File([blob], 'd3-' + customerId.replace(/[^a-zA-Z0-9_-]/g, '') + '-' + capturedAt.getTime() + '-stamped.jpg', {type:'image/jpeg'})
  } finally {
    bitmap?.close()
  }
}

export default function D3PhotoCapture({ label, customerId, gps, disabled = false, onPhoto }: Props) {
  const {tr}=useD3Translation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [shot, setShot] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }

  useEffect(() => {
    if (!shot) { setPreview(null); return }
    const url = URL.createObjectURL(shot)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [shot])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

  useEffect(() => {
    if (!open || shot || busy || !streamRef.current || !videoRef.current) return
    const video = videoRef.current
    video.srcObject = streamRef.current
    video.play().catch(() => setError('Camera preview could not start. Retry or upload a photo.'))
  }, [open, shot, busy])

  async function preparePhoto(file: File, capturedAt: Date) {
    setBusy(true)
    setError('')
    try {
      const stamped = await stampEvidence(file, gps, customerId, capturedAt)
      setShot(stamped)
      stopCamera()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Photo stamping failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function startCamera() {
    setOpen(true)
    setBusy(true)
    setError('')
    setShot(null)
    stopCamera()
    try {
      if (!gps) throw new Error('Capture GPS before taking an evidence photo.')
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is not supported. Use Upload Photo instead.')
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({audio:false, video:{facingMode:{ideal:'environment'}}})
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({audio:false, video:true})
      }
      streamRef.current = stream
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open camera.')
    } finally {
      setBusy(false)
    }
  }

  function takePhoto() {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera is not ready yet. Please try again.')
      return
    }
    const capturedAt = new Date()
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {setError('Unable to capture the photo.');return}
    ctx.drawImage(video, 0, 0)
    canvas.toBlob(blob => {
      if (!blob) {setError('Unable to save the photo. Please try again.');return}
      void preparePhoto(new File([blob], 'camera-photo.jpg', {type:'image/jpeg'}), capturedAt)
    }, 'image/jpeg', 0.88)
  }

  function close() {
    stopCamera()
    setShot(null)
    setOpen(false)
    setError('')
  }

  function confirm() {
    if (!shot) return
    onPhoto(shot)
    close()
  }

  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <button type="button" disabled={disabled || busy} onClick={startCamera} className="dui-btn dui-btn-primary gap-2">
        <Camera size={17}/> Take Photo
      </button>
      <button type="button" disabled={disabled || busy} onClick={() => uploadRef.current?.click()} className="dui-btn dui-btn-outline gap-2">
        <UploadCloud size={17}/> Upload Photo
      </button>
    </div>
    <input ref={uploadRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} disabled={disabled}
      onChange={event => {
        const file = event.target.files?.[0]
        if (file) {
          stopCamera()
          setOpen(true)
          setShot(null)
          void preparePhoto(file, new Date())
        }
        event.target.value = ''
      }}/>
    {open && <div className="space-y-3 rounded-xl border border-primary/20 bg-base-200/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">{tr('Evidence')} · {label}</p>
        <button type="button" onClick={close} aria-label="Close camera" className="dui-btn dui-btn-ghost dui-btn-xs"><X size={18}/></button>
      </div>
      {!shot && streamRef.current && <video ref={videoRef} autoPlay playsInline muted className="max-h-[50vh] w-full rounded-lg bg-black object-contain"/>}
      {preview && <img src={preview} alt={'Stamped evidence preview: '+label} className="max-h-[50vh] w-full rounded-lg object-contain"/>}
      {busy && <p className="text-sm">{tr("Preparing stamped photo…")}</p>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {!shot && streamRef.current && <button type="button" disabled={busy||!!error} onClick={takePhoto} className="dui-btn dui-btn-primary dui-btn-sm"><Camera size={16}/> {tr("Capture")}</button>}
        {shot && <>
          <button type="button" disabled={busy} onClick={startCamera} className="dui-btn dui-btn-outline dui-btn-sm"><RefreshCw size={16}/> {tr("Retake")}</button>
          <button type="button" disabled={busy} onClick={confirm} className="dui-btn dui-btn-primary dui-btn-sm"><Check size={16}/> {tr("Use Photo")}</button>
        </>}
      </div>
    </div>}
  </div>
}
