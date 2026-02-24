import { Star } from 'lucide-react'
import { Badge } from '../ui/badge'

export function ProductDetailSkeleton() {
  return (
    <div className="bg-white rounded-sm shadow-sm border border-gray-100 overflow-hidden animate-pulse">
      {/* Compact Header */}
      <div className="p-4 md:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0 space-y-2">
                {/* Product Name */}
                <div className="h-7 bg-gray-200 rounded-md w-3/4"></div>
                {/* Brand + Code */}
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>

              {/* Rating Badge */}
              <div className="flex items-center gap-1 bg-yellow-50/50 px-2 py-1 rounded-full shrink-0">
                <Star className="w-3.5 h-3.5 text-yellow-400" />
                <div className="h-4 bg-gray-300 rounded w-8"></div>
              </div>
            </div>

            {/* Status and Policies */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Badge className="h-5 w-16 bg-emerald-400"></Badge>
              <Badge variant="outline" className="h-5 w-20 border-green-300 text-transparent">
                Cancellable
              </Badge>
              <Badge variant="outline" className="h-5 w-16 border-blue-300 text-transparent">
                Returns
              </Badge>
            </div>
          </div>
        </div>

        {/* Compact Details Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-3 pt-3 border-t border-gray-100">
          <div className="space-y-1">
            <div className="h-3 bg-gray-200 rounded w-16"></div>
            <div className="h-5 bg-gray-300 rounded w-20"></div>
          </div>
          <div className="space-y-1">
            <div className="h-3 bg-gray-200 rounded w-14"></div>
            <div className="h-5 bg-gray-300 rounded w-16"></div>
          </div>
          <div className="space-y-1">
            <div className="h-3 bg-gray-200 rounded w-10"></div>
            <div className="h-5 bg-gray-300 rounded w-12"></div>
          </div>

          {/* Description Placeholder - Desktop */}
          <div className="col-span-3 sm:col-span-3 space-y-1">
            <div className="h-3 bg-gray-200 rounded w-20"></div>
            <div className="space-y-1">
              <div className="h-4 bg-gray-300 rounded"></div>
              <div className="h-4 bg-gray-300 rounded w-5/6"></div>
            </div>
          </div>
        </div>

        {/* Description for Mobile */}
        <div className="sm:hidden mt-3 pt-3 border-t border-gray-100 space-y-1">
          <div className="h-3 bg-gray-200 rounded w-20"></div>
          <div className="space-y-1">
            <div className="h-4 bg-gray-300 rounded"></div>
            <div className="h-4 bg-gray-300 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    </div>
  )
}