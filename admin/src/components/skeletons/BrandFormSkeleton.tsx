import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Image, Upload } from 'lucide-react';

export default function BrandFormSkeleton() {
  return (
    <div className="space-y-6 mx-auto p-2 relative mt-2 custom-shadow rounded-[4px] max-w-3xl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <Skeleton className="h-8 w-48" />
      </div>

      {/* Form Fields */}
      <div className="grid gap-6 md:grid-cols-1">
        {/* Brand Name */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-full rounded-[4px]" />
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-24 w-full rounded-[4px]" />
        </div>
      </div>

      {/* Active Toggle */}
      <div className="flex items-center gap-3">
        <Switch className="data-[state=checked]:bg-primary" disabled />
        <Skeleton className="h-5 w-16" />
      </div>

      {/* Logo Upload Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-1">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-4 w-32 ml-1" />
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-dashed rounded-lg p-6 opacity-50 bg-gray-50">
          <div className="flex flex-col items-center gap-2">
            <Image className="w-8 h-8 text-muted-foreground" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>

        {/* Existing Logo Placeholder */}
        <div className="relative inline-block">
          <Skeleton className="h-32 w-32 rounded border" />
          <div className="absolute top-1 right-1 flex items-center justify-center w-7 h-7 bg-red-600 rounded-full">
            <Skeleton className="h-4 w-4 rounded-full bg-white/30" />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="sticky bottom-4 z-50 flex justify-end">
        <Button disabled className="rounded-[4px] cursor-not-allowed">
          <Skeleton className="h-4 w-20" />
        </Button>
      </div>
    </div>
  );
}