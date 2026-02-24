// src/components/skeletons/CouponFormSkeleton.tsx
import { Skeleton } from '@/components/ui/skeleton'

export default function CouponFormSkeleton() {
  return (
    <div className=" mx-auto p-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Skeleton className="h-10 w-10 rounded-md" />
        <Skeleton className="h-8 w-48" />
      </div>

      {/* Form Container */}
      <div className="space-y-6 bg-white p-6 rounded-[4px] shadow">
        {/* Coupon Code */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-24 mb-2" />
          <div className="flex gap-3">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>

        {/* Discount Percentage */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-40 mb-2" />
          <Skeleton className="h-10 w-full" />
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-24 mb-2" />
          <Skeleton className="h-24 w-full" />
        </div>

        {/* Min / Max Price */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <Skeleton className="h-5 w-40 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="flex flex-col gap-1">
            <Skeleton className="h-5 w-40 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>

        {/* Valid For Days */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-32 mb-2" />
          <Skeleton className="h-10 w-full" />
        </div>

        {/* Status Toggle */}
        <div className="flex items-center gap-3">
          <Skeleton className="h-6 w-11 rounded-full" />
          <Skeleton className="h-5 w-28" />
        </div>

        {/* Submit Button */}
        <div className="sticky bottom-4 z-50 flex justify-end bg-white pt-4 -mx-6 px-6 border-t">
          <Skeleton className="h-10 w-32 rounded-[4px]" />
        </div>
      </div>
    </div>
  )
}