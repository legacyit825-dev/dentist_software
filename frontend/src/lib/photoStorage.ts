"use client"

import { useCallback, useSyncExternalStore } from "react"

const STORAGE_PREFIX = "dentora.photos.v1:"
const MAX_FILE_BYTES = 5 * 1024 * 1024

interface ClinicPhotoStore {
  patients: Record<string, string>
  staffById: Record<string, string>
  staffByEmail: Record<string, string>
}

const EMPTY_STORE: ClinicPhotoStore = {
  patients: {},
  staffById: {},
  staffByEmail: {},
}

const listeners = new Set<() => void>()
const snapshotCache = new Map<string, { raw: string | null; parsed: ClinicPhotoStore }>()

function emitChange() {
  snapshotCache.clear()
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener)
    }
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(STORAGE_PREFIX)) {
      emitChange()
    }
  }
  window.addEventListener("storage", handleStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", handleStorage)
  }
}

function storageKey(clinicId: string | number): string {
  return `${STORAGE_PREFIX}${String(clinicId)}`
}

function readStore(clinicId: string | number): ClinicPhotoStore {
  if (typeof window === "undefined" || !clinicId) return EMPTY_STORE
  const key = storageKey(clinicId)
  try {
    const raw = window.localStorage.getItem(key)
    const cached = snapshotCache.get(key)
    if (cached && cached.raw === raw) {
      return cached.parsed
    }
    if (!raw) {
      snapshotCache.set(key, { raw: null, parsed: EMPTY_STORE })
      return EMPTY_STORE
    }
    const data = JSON.parse(raw) as Partial<ClinicPhotoStore>
    const parsed: ClinicPhotoStore = {
      patients: data.patients ?? {},
      staffById: data.staffById ?? {},
      staffByEmail: data.staffByEmail ?? {},
    }
    snapshotCache.set(key, { raw, parsed })
    return parsed
  } catch {
    return EMPTY_STORE
  }
}

function writeStore(clinicId: string | number, next: ClinicPhotoStore): void {
  if (typeof window === "undefined" || !clinicId) return
  try {
    window.localStorage.setItem(storageKey(clinicId), JSON.stringify(next))
  } catch {
    // Ignore storage quota errors cleanly.
  }
  emitChange()
}

export function setPatientPhoto(
  clinicId: string | number,
  patientId: string | number,
  dataUrl: string | null
): void {
  const current = readStore(clinicId)
  const nextPatients = { ...current.patients }
  const idKey = String(patientId)
  if (dataUrl) {
    nextPatients[idKey] = dataUrl
  } else {
    delete nextPatients[idKey]
  }
  writeStore(clinicId, { ...current, patients: nextPatients })
}

export function setStaffPhoto(
  clinicId: string | number,
  staffId: string | number,
  email: string | null | undefined,
  dataUrl: string | null
): void {
  const current = readStore(clinicId)
  const nextById = { ...current.staffById }
  const nextByEmail = { ...current.staffByEmail }
  const idKey = String(staffId)
  const emailKey = email?.trim().toLowerCase()

  if (dataUrl) {
    nextById[idKey] = dataUrl
    if (emailKey) nextByEmail[emailKey] = dataUrl
  } else {
    delete nextById[idKey]
    if (emailKey) delete nextByEmail[emailKey]
  }

  writeStore(clinicId, {
    ...current,
    staffById: nextById,
    staffByEmail: nextByEmail,
  })
}

export function setStaffPhotoByEmail(
  clinicId: string | number,
  email: string,
  dataUrl: string | null
): void {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return
  const current = readStore(clinicId)
  const nextByEmail = { ...current.staffByEmail }
  if (dataUrl) {
    nextByEmail[normalized] = dataUrl
  } else {
    delete nextByEmail[normalized]
  }
  writeStore(clinicId, { ...current, staffByEmail: nextByEmail })
}

export function useClinicPhotos(clinicId: string | number) {
  const getSnapshot = useCallback(() => readStore(clinicId), [clinicId])
  const getServerSnapshot = useCallback(() => EMPTY_STORE, [])
  const store = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const getPatientPhoto = useCallback(
    (patientId: string | number | null | undefined): string | null => {
      if (patientId === null || patientId === undefined) return null
      return store.patients[String(patientId)] ?? null
    },
    [store]
  )

  const getStaffPhoto = useCallback(
    (
      staffId?: string | number | null,
      email?: string | null
    ): string | null => {
      if (staffId !== null && staffId !== undefined) {
        const byId = store.staffById[String(staffId)]
        if (byId) return byId
      }
      const normalized = email?.trim().toLowerCase()
      if (normalized && store.staffByEmail[normalized]) {
        return store.staffByEmail[normalized]
      }
      return null
    },
    [store]
  )

  return {
    getPatientPhoto,
    getStaffPhoto,
  }
}

export function resolveProfilePictureUrl(
  rawUrl?: string | null
): string | null {
  if (!rawUrl || !rawUrl.trim()) return null
  const trimmed = rawUrl.trim()
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/api/media/")
  ) {
    return trimmed
  }
  if (trimmed.startsWith("/media/")) {
    return `/api${trimmed}`
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.pathname.startsWith("/media/")) {
      return `/api${parsed.pathname}${parsed.search}`
    }
    return trimmed
  } catch {
    return trimmed.startsWith("/") ? trimmed : `/api/media/${trimmed}`
  }
}

function renderCroppedSquareCanvas(
  file: File,
  targetSize: number
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("INVALID_TYPE"))
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error("FILE_TOO_LARGE"))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error("READ_FAILED"))
    reader.onload = () => {
      const img = new window.Image()
      img.onerror = () => reject(new Error("LOAD_FAILED"))
      img.onload = () => {
        const side = Math.min(img.width, img.height)
        const sx = Math.max(0, (img.width - side) / 2)
        const sy = Math.max(0, (img.height - side) / 2)

        const canvas = document.createElement("canvas")
        canvas.width = targetSize
        canvas.height = targetSize
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject(new Error("CANVAS_UNAVAILABLE"))
          return
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize)
        resolve(canvas)
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export async function compressImageFile(
  file: File,
  targetSize = 256
): Promise<string> {
  const canvas = await renderCroppedSquareCanvas(file, targetSize)
  return canvas.toDataURL("image/jpeg", 0.82)
}

export async function compressImageToFile(
  file: File,
  targetSize = 512
): Promise<File> {
  const canvas = await renderCroppedSquareCanvas(file, targetSize)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("COMPRESS_FAILED"))
          return
        }
        resolve(
          new File([blob], "profile-picture.jpg", {
            type: "image/jpeg",
          })
        )
      },
      "image/jpeg",
      0.86
    )
  })
}
