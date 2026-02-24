// src/components/skeletons/CategoryFormSkeleton.tsx
import { Skeleton } from '@/components/ui/skeleton'

export default function CategoryFormSkeleton() {
  return (
    <div className="space-y-6 p-2 mx-auto mt-2 custom-shadow rounded-[4px]">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="h-4 w-20 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-24" />
      </div>
    </div>
  )
}