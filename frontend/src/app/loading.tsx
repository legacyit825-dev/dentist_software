export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className="size-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#087E8B]"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-[#64748B]">
          Loading Harborview Dental Clinic...
        </p>
      </div>
    </div>
  )
}
