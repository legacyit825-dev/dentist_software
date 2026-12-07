import { cn } from "cn"

interface SectionHeaderProps {
  eyebrow: string
  title: string
  description?: string
  align?: "left" | "center"
  className?: string
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" ? "mx-auto max-w-2xl text-center items-center" : "max-w-2xl text-left items-start",
        className
      )}
    >
      {eyebrow ? (
        <span className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="text-2xl font-semibold tracking-tight text-[#16324F] sm:text-3xl lg:text-[2.125rem] lg:leading-tight">
        {title}
      </h2>
      {description ? (
        <p className="text-base leading-relaxed text-[#64748B]">{description}</p>
      ) : null}
    </div>
  )
}
