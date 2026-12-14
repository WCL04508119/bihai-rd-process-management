import { Skeleton } from '@client/src/components/ui/skeleton';

const DashboardSkeleton = () => (
  <div className="space-y-5">
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {Array.from({ length: 6 }).map((_, index: number) => (
        <div key={index} className="space-y-2 rounded-md border border-border bg-card p-4">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-6 w-12" />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: 2 }).map((_, index: number) => (
        <div key={index} className="space-y-3 rounded-md border border-border bg-card p-4">
          <Skeleton className="h-4 w-24" />
          {Array.from({ length: 6 }).map((__, row: number) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-3 rounded-md border border-border bg-card p-4 lg:col-span-2">
        <Skeleton className="h-4 w-28" />
        {Array.from({ length: 7 }).map((_, row: number) => (
          <Skeleton key={row} className="h-10 w-full" />
        ))}
      </div>
      <div className="space-y-3 rounded-md border border-border bg-card p-4">
        <Skeleton className="h-4 w-20" />
        {Array.from({ length: 5 }).map((_, row: number) => (
          <Skeleton key={row} className="h-8 w-full" />
        ))}
      </div>
    </div>
    <div className="space-y-3 rounded-md border border-border bg-card p-4">
      <Skeleton className="h-4 w-24" />
      {Array.from({ length: 8 }).map((_, row: number) => (
        <Skeleton key={row} className="h-5 w-full" />
      ))}
    </div>
  </div>
);

export default DashboardSkeleton;
