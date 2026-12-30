"use client"

import { useId, useRef, useState, type ChangeEvent } from "react"
import Image from "next/image"
import { Camera, Trash2, Upload } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  compressImageFile,
  compressImageToFile,
} from "@/lib/photoStorage"

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || "?").toUpperCase()
}

interface EntityAvatarProps {
  src?: string | null
  name: string
  size?: "sm" | "md" | "lg"
  className?: string
}

const SIZE_MAP = {
  sm: { box: "size-8 text-[11px]", px: 32 },
  md: { box: "size-10 text-xs", px: 40 },
  lg: { box: "size-14 text-sm", px: 56 },
} as const

export function EntityAvatar({
  src,
  name,
  size = "md",
  className,
}: EntityAvatarProps) {
  const spec = SIZE_MAP[size]
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E2E8F0] bg-[#DFF5F5] font-semibold text-[#087E8B]",
        spec.box,
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={name}
          width={spec.px}
          height={spec.px}
          unoptimized
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  )
}

interface PhotoUploadFieldProps {
  value: string | null
  name: string
  label: string
  uploadLabel: string
  changeLabel: string
  removeLabel: string
  hint: string
  invalidTypeError: string
  fileTooLargeError: string
  busy?: boolean
  onChange?: (nextDataUrl: string | null) => void
  onFileSelect?: (nextFile: File | null) => Promise<void> | void
}

export function PhotoUploadField({
  value,
  name,
  label,
  uploadLabel,
  changeLabel,
  removeLabel,
  hint,
  invalidTypeError,
  fileTooLargeError,
  busy = false,
  onChange,
  onFileSelect,
}: PhotoUploadFieldProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  const [processing, setProcessing] = useState(false)

  const isDisabled = busy || processing

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    setError("")
    setProcessing(true)
    try {
      if (onFileSelect) {
        const compressedFile = await compressImageToFile(file)
        await onFileSelect(compressedFile)
      } else if (onChange) {
        const compressed = await compressImageFile(file)
        onChange(compressed)
      }
    } catch (err) {
      if (err instanceof Error && err.message === "FILE_TOO_LARGE") {
        setError(fileTooLargeError)
      } else if (
        err instanceof Error &&
        ["INVALID_TYPE", "READ_FAILED", "LOAD_FAILED", "CANVAS_UNAVAILABLE", "COMPRESS_FAILED"].includes(
          err.message
        )
      ) {
        setError(invalidTypeError)
      } else if (err instanceof Error && err.message) {
        setError(err.message)
      } else {
        setError(invalidTypeError)
      }
    } finally {
      setProcessing(false)
    }
  }

  async function handleRemove() {
    setError("")
    setProcessing(true)
    try {
      if (onFileSelect) {
        await onFileSelect(null)
      } else if (onChange) {
        onChange(null)
      }
    } catch (err) {
      if (err instanceof Error && err.message) {
        setError(err.message)
      }
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-[#16324F]"
      >
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <EntityAvatar src={value} name={name} size="lg" />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isDisabled}
              onClick={() => inputRef.current?.click()}
              className="h-8 border-[#E2E8F0] bg-white px-2.5 text-xs text-[#16324F] hover:border-[#087E8B]/40"
            >
              {value ? (
                <Camera className="size-3.5 text-[#087E8B]" />
              ) : (
                <Upload className="size-3.5 text-[#087E8B]" />
              )}
              <span>{value ? changeLabel : uploadLabel}</span>
            </Button>

            {value ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isDisabled}
                onClick={() => void handleRemove()}
                className="h-8 border-[#E2E8F0] bg-white px-2.5 text-xs text-[#64748B] hover:text-[#16324F]"
              >
                <Trash2 className="size-3.5" />
                <span>{removeLabel}</span>
              </Button>
            ) : null}
          </div>

          <p className="text-[11px] text-[#64748B]">{hint}</p>
          {error ? (
            <p role="alert" className="text-[11px] font-medium text-[#087E8B]">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
