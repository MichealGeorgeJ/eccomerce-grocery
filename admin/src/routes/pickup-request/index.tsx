// import { useQuery } from '@tanstack/react-query'
// import { createFileRoute, useNavigate } from '@tanstack/react-router'
// import {
//   createColumnHelper,
//   flexRender,
//   getCoreRowModel,
//   useReactTable,
//   getSortedRowModel,
// } from '@tanstack/react-table'
// import { _axios } from '@/lib/axios'
// import { Pagination } from '@/components/Pagination'
// import { z } from 'zod'
// import TableSkeleton from '@/components/skeletons/TableSkelton'
// import { Button } from '@/components/ui/button'
// import { Input } from '@/components/ui/input'
// import { ChevronDown, ChevronUp, Search, X } from 'lucide-react'
// import { useState, useEffect } from 'react'

// type shipments = {
//   _id: string
//   orderId: {
//     _id: string
//     orderId: string
//   }
//   waybill: string
//   status: number
//   createdAt: string
// }

// type ShipmentsResponse = {
//   message: string
//   status: string
//   data: shipments[]
//   total: number
//   page: number
//   limit: number
//   shipments: shipments[]
// }

// const pickupRequestSearchSchema = z.object({
//   page: z.number().default(1),
//   limit: z.number().default(10),
//   keyword: z.string().optional(),
//   status: z.string().optional(),
// })

// const columnHelper = createColumnHelper<shipments>()

// const columns = [
//   columnHelper.display({
//     id: 'S.No',
//     header: 'S.No',
//     cell: (info) => {
//       const { page = 1, limit = 10 } = Route.useSearch()
//       const rowIndex = info.row.index
//       return (page - 1) * limit + rowIndex + 1
//     },
//   }),
//   columnHelper.accessor('waybill', {
//     header: 'Way Bill',
//     cell: (info) => (
//       <span className="font-medium text-primary">{info.getValue() || '-'}</span>
//     ),
//   }),

//   columnHelper.accessor('orderId.orderId', {
//     header: 'OrderId',
//     cell: (info) => info.getValue() || '-',
//   }),

//   columnHelper.accessor('createdAt', {
//     header: 'Order Date',
//     cell: (info) =>
//       new Date(info.getValue()).toLocaleDateString('en-IN', {
//         year: 'numeric',
//         month: 'short',
//         day: 'numeric',
//       }),
//   }),
// ]

// export const Route = createFileRoute('/pickup-request/')({
//   component: RouteComponent,
//   validateSearch: pickupRequestSearchSchema,
//   staticData: {
//     title: 'shipments',
//   },
// })

// function RouteComponent() {
//   const navigate = useNavigate({ from: '/pickup-request' })
//   const searchParams = Route.useSearch()
//   const { page, limit, keyword, status = 'CREATED' } = searchParams

//   const [searchInput, setSearchInput] = useState(keyword || '')

//   useEffect(() => {
//     const timer = setTimeout(() => {
//       navigate({
//         search: (prev) => ({
//           ...prev,
//           page: 1,
//           keyword: searchInput || undefined,
//         }),
//       })
//     }, 500)
//     return () => clearTimeout(timer)
//   }, [searchInput, navigate])

//   useEffect(() => {
//     setSearchInput(keyword || '')
//   }, [keyword])

//   const { data, isLoading, error } = useQuery<ShipmentsResponse>({
//     queryKey: ['pickup-request', page, limit, keyword, status],
//     queryFn: async () => {
//       const params = new URLSearchParams({
//         page: page.toString(),
//         limit: limit.toString(),
//       })
//       if (keyword) params.append('search', keyword)
//       if (status) params.append('status', status)

//       const response = await _axios.get(`/admin/shipments?${params}`)
//       return response.data
//     },
//   })

//   const handlePageChange = (newPage: number) => {
//     navigate({ search: (prev) => ({ ...prev, page: newPage }) })
//   }

//   const handleLimitChange = (newLimit: number) => {
//     navigate({ search: (prev) => ({ ...prev, page: 1, limit: newLimit }) })
//   }

//   const table = useReactTable({
//     data: data?.shipments || [],
//     columns,
//     getCoreRowModel: getCoreRowModel(),
//     getSortedRowModel: getSortedRowModel(),
//   })

//   if (error) {
//     return (
//       <div className="p-6 text-center">
//         <div className="text-red-500 text-lg">Error loading orders</div>
//         <div className="text-sm text-muted-foreground mt-2">
//           {(error as Error).message}
//         </div>
//         <Button
//           variant="outline"
//           onClick={() => window.location.reload()}
//           className="mt-4"
//         >
//           Retry
//         </Button>
//       </div>
//     )
//   }

//   const totalItems = data?.total || 0
//   const totalPages = Math.ceil(totalItems / limit)
//   const itemsPerPage = data?.limit || limit

//   return (
//     <div className="mx-auto p-2">
//       <div className="flex flex-col gap-3 mb-4">
//         <div className="flex flex-col sm:flex-row gap-3">
//           <div className="flex flex-col sm:flex-row gap-2 flex-1">
//             <div className="relative flex-1 sm:max-w-xs">
//               <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
//               <Input
//                 placeholder="Search orders..."
//                 value={searchInput}
//                 onChange={(e) => setSearchInput(e.target.value)}
//                 className="pl-10 h-9"
//               />
//               {searchInput && (
//                 <button
//                   onClick={() => setSearchInput('')}
//                   className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
//                 >
//                   <X className="h-4 w-4" />
//                 </button>
//               )}
//             </div>
//           </div>
//         </div>
//       </div>

//       {isLoading ? (
//         <TableSkeleton columnsCount={columns.length} rowsCount={limit} />
//       ) : (
//         <div className="bg-white rounded-sm shadow-none border mt-5">
//           <div className="rounded-sm overflow-auto min-h-[70dvh] max-h-[70dvh]">
//             <table className="min-w-full divide-y divide-gray-200">
//               <thead className="bg-gray-50 sticky top-0 z-10">
//                 {table.getHeaderGroups().map((headerGroup) => (
//                   <tr key={headerGroup.id}>
//                     {headerGroup.headers.map((header) => (
//                       <th
//                         key={header.id}
//                         className="group px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
//                         onClick={header.column.getToggleSortingHandler()}
//                       >
//                         <div className="flex items-center gap-1">
//                           {flexRender(
//                             header.column.columnDef.header,
//                             header.getContext(),
//                           )}
//                           {header.column.getCanSort() && (
//                             <span
//                               className={`transition-opacity ${header.column.getIsSorted() ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
//                             >
//                               {header.column.getIsSorted() === 'asc' ? (
//                                 <ChevronDown className="w-4 h-4" />
//                               ) : header.column.getIsSorted() === 'desc' ? (
//                                 <ChevronUp className="w-4 h-4" />
//                               ) : (
//                                 <ChevronDown className="w-4 h-4 text-gray-400" />
//                               )}
//                             </span>
//                           )}
//                         </div>
//                       </th>
//                     ))}
//                   </tr>
//                 ))}
//               </thead>
//               <tbody className="bg-white divide-y divide-gray-200">
//                 {table.getRowModel().rows.map((row) => (
//                   <tr
//                     key={row.id}
//                     className="hover:bg-gray-50 transition-colors"
//                   >
//                     {row.getVisibleCells().map((cell) => (
//                       <td
//                         key={cell.id}
//                         className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
//                       >
//                         {flexRender(
//                           cell.column.columnDef.cell,
//                           cell.getContext(),
//                         )}
//                       </td>
//                     ))}
//                   </tr>
//                 ))}
//                 {table.getRowModel().rows.length === 0 && (
//                   <tr>
//                     <td
//                       colSpan={columns.length}
//                       className="px-6 py-12 text-center text-gray-500"
//                     >
//                       No orders found
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//           <Pagination
//             currentPage={page}
//             totalPages={totalPages}
//             totalItems={totalItems}
//             itemsPerPage={itemsPerPage}
//             onPageChange={handlePageChange}
//             onLimitChange={handleLimitChange}
//             className="p-6 bg-gray-50 border-t"
//           />
//         </div>
//       )}
//     </div>
//   )
// }
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
} from '@tanstack/react-table'
import { _axios } from '@/lib/axios'
import { Pagination } from '@/components/Pagination'
import { z } from 'zod'
import TableSkeleton from '@/components/skeletons/TableSkelton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronDown, ChevronUp, Search, X, Calendar } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

type shipments = {
  _id: string
  orderId: {
    _id: string
    orderId: string
  }
  waybill: string
  status: string
  createdAt: string
}

type ShipmentsResponse = {
  message: string
  status: string
  data: shipments[]
  total: number
  page: number
  limit: number
  shipments: shipments[]
}

const pickupRequestSearchSchema = z.object({
  page: z.number().default(1),
  limit: z.number().default(10),
  keyword: z.string().optional(),
  status: z.string().optional(),
})

const columnHelper = createColumnHelper<shipments>()

export const Route = createFileRoute('/pickup-request/')({
  component: RouteComponent,
  validateSearch: pickupRequestSearchSchema,
  staticData: {
    title: 'shipments',
  },
})

function RouteComponent() {
  const navigate = useNavigate({ from: '/pickup-request' })
  const searchParams = Route.useSearch()
  const { page, limit, keyword, status = 'CREATED' } = searchParams
  const queryClient = useQueryClient()

  const [searchInput, setSearchInput] = useState(keyword || '')
  const [selectedShipments, setSelectedShipments] = useState<string[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [pickupDetails, setPickupDetails] = useState({
    pickup_location: '',
    pickup_date: '',
    pickup_time: '',
  })

  const columns = [
    columnHelper.display({
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => {
            table.toggleAllPageRowsSelected(!!value)
            if (value) {
              setSelectedShipments(
                table.getRowModel().rows.map((row) => row.original._id),
              )
            } else {
              setSelectedShipments([])
            }
          }}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selectedShipments.includes(row.original._id)}
          onCheckedChange={(value) => {
            if (value) {
              setSelectedShipments((prev) => [...prev, row.original._id])
            } else {
              setSelectedShipments((prev) =>
                prev.filter((id) => id !== row.original._id),
              )
            }
          }}
        />
      ),
    }),
    columnHelper.display({
      id: 'S.No',
      header: 'S.No',
      cell: (info) => {
        const rowIndex = info.row.index
        return (page - 1) * limit + rowIndex + 1
      },
    }),
    columnHelper.accessor('waybill', {
      header: 'Way Bill',
      cell: (info) => (
        <span className="font-medium text-primary">
          {info.getValue() || '-'}
        </span>
      ),
    }),
    columnHelper.accessor('orderId.orderId', {
      header: 'OrderId',
      cell: (info) => info.getValue() || '-',
    }),
    columnHelper.accessor('createdAt', {
      header: 'Order Date',
      cell: (info) =>
        new Date(info.getValue()).toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
    }),
  ]

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate({
        search: (prev) => ({
          ...prev,
          page: 1,
          keyword: searchInput || undefined,
        }),
      })
    }, 500)
    return () => clearTimeout(timer)
  }, [searchInput, navigate])

  useEffect(() => {
    setSearchInput(keyword || '')
  }, [keyword])

  const { data, isLoading, error } = useQuery<ShipmentsResponse>({
    queryKey: ['pickup-request', page, limit, keyword, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      if (keyword) params.append('search', keyword)
      if (status) params.append('status', status)

      const response = await _axios.get(`/admin/shipments?${params}`)
      return response.data
    },
  })

  const schedulePickupMutation = useMutation({
    mutationFn: async (shipmentIds: string[]) => {
      const response = await _axios.post('/admin/shipments/schedule-pickup', {
        shipmentIds,
        pickup_location: pickupDetails.pickup_location,
        pickup_date: pickupDetails.pickup_date,
        pickup_time: pickupDetails.pickup_time,
        expected_package_count: shipmentIds.length.toString(),
      })
      return response.data
    },
    onSuccess: () => {
      toast.success('Pickup scheduled successfully!')
      setIsDialogOpen(false)
      setSelectedShipments([])
      setPickupDetails({
        pickup_location: '',
        pickup_date: '',
        pickup_time: '',
      })
      queryClient.invalidateQueries({ queryKey: ['pickup-request'] })
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to schedule pickup')
    },
  })

  const handleSchedulePickup = () => {
    if (selectedShipments.length === 0) {
      toast.error('Please select at least one shipment')
      return
    }
    setIsDialogOpen(true)
  }

  const handleConfirmSchedule = () => {
    if (
      !pickupDetails.pickup_location ||
      !pickupDetails.pickup_date ||
      !pickupDetails.pickup_time
    ) {
      toast.error('Please fill all pickup details')
      return
    }
    schedulePickupMutation.mutate(selectedShipments)
  }

  const handlePageChange = (newPage: number) => {
    navigate({ search: (prev) => ({ ...prev, page: newPage }) })
  }

  const handleLimitChange = (newLimit: number) => {
    navigate({ search: (prev) => ({ ...prev, page: 1, limit: newLimit }) })
  }

  const table = useReactTable({
    data: data?.shipments || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  if (error) {
    return (
      <div className="p-6 text-center">
        <div className="text-red-500 text-lg">Error loading orders</div>
        <div className="text-sm text-muted-foreground mt-2">
          {(error as Error).message}
        </div>
        <Button
          variant="outline"
          onClick={() => window.location.reload()}
          className="mt-4"
        >
          Retry
        </Button>
      </div>
    )
  }

  const totalItems = data?.total || 0
  const totalPages = Math.ceil(totalItems / limit)
  const itemsPerPage = data?.limit || limit

  return (
    <div className="mx-auto p-2">
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search orders..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10 h-9"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {selectedShipments.length > 0 && (
            <Button onClick={handleSchedulePickup} className="gap-2">
              <Calendar className="h-4 w-4" />
              Schedule Pickup ({selectedShipments.length})
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton columnsCount={columns.length} rowsCount={limit} />
      ) : (
        <div className="bg-white rounded-sm shadow-none border mt-5">
          <div className="rounded-sm overflow-auto min-h-[70dvh] max-h-[70dvh]">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={header.id}
                        className="group px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={
                          header.column.getCanSort()
                            ? header.column.getToggleSortingHandler()
                            : undefined
                        }
                      >
                        <div className="flex items-center gap-1">
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {header.column.getCanSort() && (
                            <span
                              className={`transition-opacity ${header.column.getIsSorted() ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                            >
                              {header.column.getIsSorted() === 'asc' ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : header.column.getIsSorted() === 'desc' ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      No orders found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            className="p-6 bg-gray-50 border-t"
          />
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Pickup</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pickup_location">Pickup Location</Label>
              <Input
                id="pickup_location"
                placeholder="Enter pickup location"
                value={pickupDetails.pickup_location}
                onChange={(e) =>
                  setPickupDetails((prev) => ({
                    ...prev,
                    pickup_location: e.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pickup_date">Pickup Date</Label>
              <Input
                id="pickup_date"
                type="date"
                value={pickupDetails.pickup_date}
                onChange={(e) =>
                  setPickupDetails((prev) => ({
                    ...prev,
                    pickup_date: e.target.value,
                  }))
                }
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pickup_time">Pickup Time</Label>
              <Input
                id="pickup_time"
                type="time"
                value={pickupDetails.pickup_time}
                onChange={(e) =>
                  setPickupDetails((prev) => ({
                    ...prev,
                    pickup_time: e.target.value,
                  }))
                }
              />
            </div>
            <div className="text-sm text-gray-500">
              Selected shipments: {selectedShipments.length}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSchedule}
              disabled={schedulePickupMutation.isPending}
            >
              {schedulePickupMutation.isPending
                ? 'Scheduling...'
                : 'Confirm Schedule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
