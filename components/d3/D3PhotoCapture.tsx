'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Check, RefreshCw, UploadCloud, X } from 'lucide-react'

type Props = {
  label: string
  disabled?: boolean
  onPhoto: (file: File) => void
}

/** Explicit camera workflow, with upload fallback for browsers without camera access. */
export default function D3PhotoCapture({ label, disabled = false, onPhoto }: Props) {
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

  async function startCamera() {
    setOpen(true)
    setBusy(true)
    setError('')
    setShot(null)
    stopCamera()
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is not supported in this browser. Use Upload Photo instead.')
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } })
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true })
      }
      streamRef.current = stream
      // React may render the video element after the permission prompt resolves.
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => setError('Camera preview could not start. Please retry or upload a photo.'))
        }
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open camera. Please allow camera permission or upload a photo.')
    } finally { setBusy(false) }
  }

  function takePhoto() {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera is not ready yet. Please try again.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) { setError('Unable to capture the photo.'); return }
    ctx.drawImage(video, 0, 0)
    canvas.toBlob(blob => {
      if (!blob) { setError('Unable to save the photo. Please try again.'); return }
      setShot(new File([blob], 'field-' + Date.now() + '.jpg', { type: 'image/jpeg' }))
      stopCamera()
      setError('')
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
      <button type="button" disabled={disabled} onClick={startCamera} className="dui-btn dui-btn-primary gap-2">
        <Camera size={17}/> Take Photo
      </button>
      <button type="button" disabled={disabled} onClick={() => uploadRef.current?.click()} className="dui-btn dui-btn-outline gap-2">
        <UploadCloud size={17}/> Upload Photo
      </button>
    </div>
    <input ref={uploadRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} disabled={disabled}
      onChange={event => {
        const file = event.target.files?.[0]
        if (file) onPhoto(file)
        event.target.value = ''
      }} />
    {open && <div className="space-y-3 rounded-xl border border-primary/20 bg-base-200/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">Camera · {label}</p>
        <button type="button" onClick={close} aria-label="Close camera" className="dui-btn dui-btn-ghost dui-btn-xs"><X size={18}/></button>
      </div>
      {!shot && <video ref={videoRef} autoPlay playsInline muted className="max-h-[50vh] w-full rounded-lg bg-black object-contain" />}
      {preview && <img src={preview} alt={'Photo preview: ' + label} className="max-h-[50vh] w-full rounded-lg object-contain" />}
      {busy && <p className="text-sm">Opening camera…</p>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {!shot && <button type="button" disabled={busy||!!error} onClick={takePhoto} className="dui-btn dui-btn-primary dui-btn-sm"><Camera size={16}/> Capture</button>}
        {shot && <>
          <button type="button" onClick={startCamera} className="dui-btn dui-btn-outline dui-btn-sm"><RefreshCw size={16}/> Retake</button>
          <button type="button" onClick={confirm} className="dui-btn dui-btn-primary dui-btn-sm"><Check size={16}/> Use Photo</button>
        </>}
      </div>
    </div>}
  </div>
}
