

export default function ProductFormSkeleton() {
  return (
<div className="space-y-6 mx-auto p-2 animate-pulse">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="h-8 w-48 bg-gray-200 rounded"></div>
          <div className="h-10 w-36 bg-gray-200 rounded"></div>
        </div>

        {/* Basic Fields Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-24 bg-gray-200 rounded"></div>
              <div className="h-10 w-full bg-gray-200 rounded-[4px]"></div>
            </div>
          ))}
        </div>

        {/* Toggles */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-6 bg-gray-200 rounded-full"></div>
            <div className="h-4 w-48 bg-gray-200 rounded"></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-6 bg-gray-200 rounded-full"></div>
            <div className="h-4 w-48 bg-gray-200 rounded"></div>
          </div>
        </div>

        {/* Primary Variant Section */}
        <div className="space-y-4">
          <div className="h-7 w-40 bg-gray-200 rounded"></div>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
                {/* Special handling for color picker */}
                {i === 0 ? (
                  <div className="h-10 w-full bg-gray-200 rounded-[4px] flex items-center px-3">
                    <div className="w-6 h-6 bg-gray-300 rounded mr-2"></div>
                    <div className="h-3 w-24 bg-gray-300 rounded"></div>
                  </div>
                ) : (
                  <div className="h-10 w-full bg-gray-200 rounded-[4px]"></div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* File Uploads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Size Chart */}
          <div className="space-y-3">
            <div className="h-5 w-32 bg-gray-200 rounded"></div>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-10">
              <div className="space-y-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full mx-auto"></div>
                <div className="h-4 w-48 bg-gray-200 rounded mx-auto"></div>
              </div>
            </div>
          </div>

          {/* Variant Images */}
          <div className="space-y-3">
            <div className="h-5 w-40 bg-gray-200 rounded"></div>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-10">
              <div className="space-y-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full mx-auto"></div>
                <div className="h-4 w-56 bg-gray-200 rounded mx-auto"></div>
              </div>
            </div>
            <div className="flex gap-3 mt-3">
              <div className="w-28 h-28 bg-gray-200 rounded"></div>
              <div className="w-28 h-28 bg-gray-200 rounded"></div>
              <div className="w-28 h-28 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <div className="h-10 w-40 bg-gray-200 rounded-[4px]"></div>
        </div>
      </div>
  )
}
