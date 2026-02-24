// import { format, parseISO } from 'date-fns'

// interface TimelineEntry {
//   status: string
//   updatedAt: string
// }

// interface OrderTrackerProps {
//   statusTimeline: TimelineEntry[]
//   currentStatus?: string // optional fallback if not in timeline
// }

// const statusConfig: Record<string, { title: string; order: number }> = {
//   PENDING: { title: 'Order Placed', order: 1 },
//   CONFIRMED: { title: 'Order Confirmed', order: 2 },
//   // PROCESSING: { title: 'In Progress', order: 3 },
//   // SHIPPED: { title: 'Shipped', order: 4 },
//   OUT_FOR_DELIVERY: { title: 'Out for Delivery', order: 5 },
//   DELIVERED: { title: 'Delivered', order: 6 },
//   CANCELLED: { title: 'Cancelled', order: 7 },
//   // RETURNED: { title: 'Returned', order: 8 },
// }

// const allPossibleSteps = Object.entries(statusConfig)
//   .sort((a, b) => a[1].order - b[1].order)
//   .map(([key, value]) => ({ status: key, ...value }))

// const OrderTracker: React.FC<OrderTrackerProps> = ({
//   statusTimeline,
//   currentStatus,
// }) => {
//   // Determine the latest status
//   const latestStatus =
//     statusTimeline.length > 0
//       ? statusTimeline[statusTimeline.length - 1].status
//       : currentStatus || 'PENDING'

//   // Build dynamic steps
//   const steps = allPossibleSteps.map((step) => {
//     const timelineEntry = statusTimeline.find((t) => t.status === step.status)
//     const isCompleted = statusConfig[latestStatus]?.order >= step.order
//     const isCurrent = latestStatus === step.status

//     let date = ''
//     if (timelineEntry) {
//       date = format(parseISO(timelineEntry.updatedAt), 'EEE, d MMM yyyy')
//     } else if (isCurrent) {
//       date = 'In Progress'
//     } else if (step.status === 'DELIVERED' && isCompleted) {
//       date = 'Delivered'
//     } else if (
//       !timelineEntry &&
//       step.order > statusConfig[latestStatus].order
//     ) {
//       date = 'Pending'
//     }

//     return {
//       title: step.title,
//       date,
//       status: isCompleted ? 'completed' : isCurrent ? 'current' : 'pending',
//     }
//   })

//   // Calculate progress for desktop horizontal bar
//   const completedCount = steps.filter((s) => s.status === 'completed').length
//   const progressPercentage = ((completedCount - 1) / (steps.length - 1)) * 100

//   return (
//     <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4 md:p-8">
//       {/* Mobile View - Vertical */}
//       <div className="block md:hidden">
//         <div className="space-y-6">
//           {steps.map((step, index) => (
//             <div key={index} className="relative flex gap-4">
//               {/* Icon and Line Container */}
//               <div className="flex flex-col items-center">
//                 {/* Icon */}
//                 <div
//                   className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${
//                     step.status === 'completed'
//                       ? 'bg-green-600'
//                       : step.status === 'current'
//                         ? 'bg-blue-600'
//                         : 'border-2 border-gray-300 bg-white'
//                   }`}
//                 >
//                   {step.status === 'completed' ? (
//                     <svg
//                       className="h-5 w-5 text-white"
//                       fill="none"
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth="2"
//                       viewBox="0 0 24 24"
//                       stroke="currentColor"
//                     >
//                       <path d="M5 13l4 4L19 7" />
//                     </svg>
//                   ) : (
//                     <div
//                       className={`h-3 w-3 rounded-full ${
//                         step.status === 'current'
//                           ? 'bg-blue-600'
//                           : 'bg-gray-300'
//                       }`}
//                     />
//                   )}
//                 </div>

//                 {/* Vertical Line */}
//                 {index < steps.length - 1 && (
//                   <div
//                     className={`h-12 w-0.5 ${
//                       step.status === 'completed'
//                         ? 'bg-green-600'
//                         : 'bg-gray-300'
//                     }`}
//                   />
//                 )}
//               </div>

//               {/* Content */}
//               <div className="flex-1 pb-2">
//                 <p className="text-sm font-medium text-gray-900">
//                   {step.title}
//                 </p>
//                 <p className="mt-1 text-xs text-gray-500">{step.date}</p>
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>

//       {/* Desktop View - Horizontal */}
//       <div className="hidden md:block">
//         <div className="relative">
//           {/* Background Line */}
//           <div className="absolute left-6 right-6 top-6 h-0.5 bg-gray-200" />

//           {/* Progress Line */}
//           <div
//             className="absolute left-6 top-6 h-0.5 bg-green-600 transition-all duration-500 ease-out"
//             style={{
//               width: `calc(${progressPercentage}% * (100% - 3rem) / 100 + 1.5rem)`, // +1.5rem to reach center of current step
//             }}
//           />

//           {/* Steps */}
//           <div className="relative flex justify-between">
//             {steps.map((step, index) => (
//               <div key={index} className="flex flex-col items-center">
//                 {/* Icon */}
//                 <div
//                   className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
//                     step.status === 'completed'
//                       ? 'bg-green-600'
//                       : step.status === 'current'
//                         ? 'bg-blue-600 ring-4 ring-blue-100'
//                         : 'border-2 border-gray-300 bg-white'
//                   }`}
//                 >
//                   {step.status === 'completed' ? (
//                     <svg
//                       className="h-6 w-6 text-white"
//                       fill="none"
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth="2"
//                       viewBox="0 0 24 24"
//                       stroke="currentColor"
//                     >
//                       <path d="M5 13l4 4L19 7" />
//                     </svg>
//                   ) : (
//                     <div
//                       className={`h-4 w-4 rounded-full ${
//                         step.status === 'current' ? 'bg-white' : 'bg-gray-300'
//                       }`}
//                     />
//                   )}
//                 </div>

//                 {/* Content */}
//                 <div className="mt-4 text-center w-32">
//                   <p className="text-sm font-medium text-gray-900">
//                     {step.title}
//                   </p>
//                   <p className="mt-1 text-xs text-gray-500">{step.date}</p>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

// export default OrderTracker
import { format, parseISO } from 'date-fns'

interface TimelineEntry {
  status: string
  updatedAt: string
  remarks?: string
}

interface OrderTrackerProps {
  statusTimeline: TimelineEntry[]
  currentStatus?: string // optional fallback if not in timeline
}

const statusConfig: Record<string, { title: string; order: number }> = {
  PENDING: { title: 'Order Placed', order: 1 },
  CONFIRMED: { title: 'Order Confirmed', order: 2 },
  OUT_FOR_DELIVERY: { title: 'Out for Delivery', order: 3 },
  DELIVERED: { title: 'Delivered', order: 4 },
  CANCELLED: { title: 'Cancelled', order: 99 }, // Special order for cancelled
}

const OrderTracker: React.FC<OrderTrackerProps> = ({
  statusTimeline,
  currentStatus,
}) => {
  // Determine the latest status
  const latestStatus =
    statusTimeline.length > 0
      ? statusTimeline[statusTimeline.length - 1].status
      : currentStatus || 'PENDING'

  const isCancelled = latestStatus === 'CANCELLED'

  // Get cancellation details if cancelled
  const cancelledEntry = statusTimeline.find((t) => t.status === 'CANCELLED')

  // Filter steps - exclude CANCELLED from normal flow
  const normalSteps = Object.entries(statusConfig)
    .filter(([key]) => key !== 'CANCELLED')
    .sort((a, b) => a[1].order - b[1].order)
    .map(([key, value]) => ({ status: key, ...value }))

  // Build dynamic steps
  const steps = normalSteps.map((step) => {
    const timelineEntry = statusTimeline.find((t) => t.status === step.status)
    const isCompleted = isCancelled
      ? timelineEntry !== undefined // Only show completed steps before cancellation
      : statusConfig[latestStatus]?.order >= step.order
    const isCurrent = !isCancelled && latestStatus === step.status

    let date = ''
    if (timelineEntry) {
      date = format(parseISO(timelineEntry.updatedAt), 'EEE, d MMM yyyy')
    } else if (isCurrent) {
      date = 'In Progress'
    } else if (step.status === 'DELIVERED' && isCompleted && !isCancelled) {
      date = 'Delivered'
    } else if (
      !timelineEntry &&
      step.order > statusConfig[latestStatus]?.order
    ) {
      date = 'Pending'
    }

    return {
      title: step.title,
      date,
      status: isCancelled
        ? timelineEntry
          ? 'completed'
          : 'cancelled'
        : isCompleted
          ? 'completed'
          : isCurrent
            ? 'current'
            : 'pending',
    }
  })

  // Calculate progress for desktop horizontal bar
  const completedCount = steps.filter((s) => s.status === 'completed').length
  const progressPercentage = isCancelled
    ? ((completedCount - 1) / (steps.length - 1)) * 100
    : ((completedCount - 1) / (steps.length - 1)) * 100

  return (
    <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4 md:p-8">
      {/* Cancellation Alert */}
      {isCancelled && cancelledEntry && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-red-800">
                Order Cancelled
              </h3>
              <p className="mt-1 text-sm text-red-700">
                {format(
                  parseISO(cancelledEntry.updatedAt),
                  'EEE, d MMM yyyy h:mm a',
                )}
              </p>
              {cancelledEntry.remarks && (
                <p className="mt-2 text-sm text-red-600">
                  {cancelledEntry.remarks}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile View - Vertical */}
      <div className="block md:hidden">
        <div className="space-y-6">
          {steps.map((step, index) => (
            <div key={index} className="relative flex gap-4">
              {/* Icon and Line Container */}
              <div className="flex flex-col items-center">
                {/* Icon */}
                <div
                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${
                    step.status === 'completed'
                      ? 'bg-green-600'
                      : step.status === 'current'
                        ? 'bg-blue-600'
                        : step.status === 'cancelled'
                          ? 'border-2 border-red-300 bg-red-50'
                          : 'border-2 border-gray-300 bg-white'
                  }`}
                >
                  {step.status === 'completed' ? (
                    <svg
                      className="h-5 w-5 text-white"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  ) : step.status === 'cancelled' ? (
                    <svg
                      className="h-5 w-5 text-red-400"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <div
                      className={`h-3 w-3 rounded-full ${
                        step.status === 'current'
                          ? 'bg-blue-600'
                          : 'bg-gray-300'
                      }`}
                    />
                  )}
                </div>

                {/* Vertical Line */}
                {index < steps.length - 1 && (
                  <div
                    className={`h-12 w-0.5 ${
                      step.status === 'completed'
                        ? 'bg-green-600'
                        : step.status === 'cancelled'
                          ? 'bg-red-200'
                          : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 pb-2">
                <p
                  className={`text-sm font-medium ${
                    step.status === 'cancelled'
                      ? 'text-red-400 line-through'
                      : 'text-gray-900'
                  }`}
                >
                  {step.title}
                </p>
                <p
                  className={`mt-1 text-xs ${
                    step.status === 'cancelled'
                      ? 'text-red-400'
                      : 'text-gray-500'
                  }`}
                >
                  {step.date || 'Cancelled'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop View - Horizontal */}
      <div className="hidden md:block">
        <div className="relative">
          {/* Background Line */}
          <div
            className={`absolute left-6 right-6 top-6 h-0.5 ${
              isCancelled ? 'bg-red-100' : 'bg-gray-200'
            }`}
          />

          {/* Progress Line */}
          <div
            className={`absolute left-6 top-6 h-0.5 transition-all duration-500 ease-out ${
              isCancelled ? 'bg-red-400' : 'bg-green-600'
            }`}
            style={{
              width: `calc(${progressPercentage}% * (100% - 3rem) / 100 + 1.5rem)`,
            }}
          />

          {/* Steps */}
          <div className="relative flex justify-between">
            {steps.map((step, index) => (
              <div key={index} className="flex flex-col items-center">
                {/* Icon */}
                <div
                  className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                    step.status === 'completed'
                      ? 'bg-green-600'
                      : step.status === 'current'
                        ? 'bg-blue-600 ring-4 ring-blue-100'
                        : step.status === 'cancelled'
                          ? 'border-2 border-red-300 bg-red-50'
                          : 'border-2 border-gray-300 bg-white'
                  }`}
                >
                  {step.status === 'completed' ? (
                    <svg
                      className="h-6 w-6 text-white"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  ) : step.status === 'cancelled' ? (
                    <svg
                      className="h-6 w-6 text-red-400"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <div
                      className={`h-4 w-4 rounded-full ${
                        step.status === 'current' ? 'bg-white' : 'bg-gray-300'
                      }`}
                    />
                  )}
                </div>

                {/* Content */}
                <div className="mt-4 text-center w-32">
                  <p
                    className={`text-sm font-medium ${
                      step.status === 'cancelled'
                        ? 'text-red-400 line-through'
                        : 'text-gray-900'
                    }`}
                  >
                    {step.title}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      step.status === 'cancelled'
                        ? 'text-red-400'
                        : 'text-gray-500'
                    }`}
                  >
                    {step.date || 'Cancelled'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderTracker
