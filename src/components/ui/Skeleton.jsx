import { cn } from "@/lib/utils";

/** Shimmering loading placeholder. */
export function Skeleton({ className, ...rest }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" {...rest} />;
}

/** 4:5 photo placeholder shaped like an ad card image. */
export function MediaSkeleton({ className }) {
  return <Skeleton className={cn("media-4x5", className)} />;
}

/**
 * Matches the AdCard footprint: photo top (4:3 on phones, 16:10 from md), then
 * title, location, description, chips and a full-width View profile button with
 * the contact circles beside it. The placeholder mirrors the real shape so the
 * grid never reflows when data lands.
 */
export function AdCardSkeleton() {
  return (
    <div className="surface flex flex-col overflow-hidden" aria-hidden="true">
      <Skeleton className="aspect-[4/3] w-full rounded-none md:aspect-[16/10]" />
      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <div className="mt-1 flex gap-1.5">
          <Skeleton className="h-6 w-14 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="hidden h-6 w-16 rounded-full sm:block" />
        </div>
        <div className="mt-auto flex flex-col gap-2.5 pt-4 md:flex-row md:items-center md:justify-between">
          <Skeleton className="h-11 w-full rounded-[10px] md:h-10 md:w-32" />
          <div className="flex justify-end gap-1.5">
            <Skeleton className="size-10 rounded-[10px]" />
            <Skeleton className="size-10 rounded-[10px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Same responsive grid as AdGrid: two per row from `xs` up. */
export function AdGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 md:gap-6">
      {Array.from({ length: count }, (_, i) => (
        <AdCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function AdDetailSkeleton() {
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 lg:gap-10">
      <div className="space-y-3">
        <MediaSkeleton className="rounded-[14px]" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-16 rounded-[8px]" />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-8 w-3/5" />
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

export function RowsSkeleton({ rows = 5, className }) {
  return (
    <div className={cn("space-y-2.5", className)} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-[10px]" />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="space-y-px" aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-3 px-4 py-3.5">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
