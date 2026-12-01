import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn("flex", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn(
        "bg-subtle rounded-pill flex flex-row items-center gap-1 p-1.5",
        className
      )}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & React.ComponentProps<"button">

// A button, not a link: our tables change page with client state, not the URL.
function PaginationLink({ className, isActive, ...props }: PaginationLinkProps) {
  return (
    <button
      type="button"
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={cn(
        "rounded-pill text-btn-sm text-ink hover:bg-muted disabled:text-ink-disabled inline-flex h-10 min-w-10 items-center justify-center gap-1.5 px-3 transition-colors disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        isActive && "bg-inverse text-on-inverse hover:bg-inverse",
        className
      )}
      {...props}
    />
  )
}

function PaginationPrevious({
  className,
  label = "Prev",
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  /** Visible text. Pass translated text on translated screens. */
  label?: string
}) {
  return (
    <PaginationLink
      aria-label="Go to previous page"
      className={cn("tracking-wider uppercase", className)}
      {...props}
    >
      <ChevronLeftIcon />
      <span className="hidden sm:block">{label}</span>
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  label = "Next",
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  /** Visible text. Pass translated text on translated screens. */
  label?: string
}) {
  return (
    <PaginationLink
      aria-label="Go to next page"
      className={cn("tracking-wider uppercase", className)}
      {...props}
    >
      <span className="hidden sm:block">{label}</span>
      <ChevronRightIcon />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="pagination-ellipsis"
      className={cn(
        "text-btn-sm text-ink flex h-10 min-w-10 items-center justify-center",
        className
      )}
      {...props}
    >
      <span aria-hidden>…</span>
      <span className="sr-only">More pages</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationLink,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
}
