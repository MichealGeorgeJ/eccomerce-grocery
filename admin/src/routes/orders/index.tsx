import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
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
import { ChevronDown, ChevronUp, Eye, Search, X } from 'lucide-react'
import { useState, useEffect } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Order = {
  _id: string
  orderId: string
  mobile: string
  totalAmount: number
  orderStatus: string
  createdAt: string
  userId: {
    name: string
    mobile: number
  }
  paymentStatus: string
  shipmentId: {
    status: string
  }
}

type OrdersResponse = {
  message: string
  status: string
  data: Order[]
  total: number
  page: number
  limit: number
  orders: Order[]
}

const orderSearchSchema = z.object({
  page: z.number().default(1),
  limit: z.number().default(10),
  keyword: z.string().optional(),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
})

const columnHelper = createColumnHelper<Order>()

const getStatusColor = (status: Order['orderStatus']) => {
  const colors: any = {
    PENDING: 'text-yellow-600 bg-yellow-50',
    processing: 'text-blue-600 bg-blue-50',
    shipped: 'text-purple-600 bg-purple-50',
    delivered: 'text-green-600 bg-green-50',
    cancelled: 'text-red-600 bg-red-50',
  }
  return colors[status] || 'text-gray-600 bg-gray-50'
}

const columns = [
  columnHelper.display({
    id: 'S.No',
    header: 'S.No',
    cell: (info) => {
      const { page = 1, limit = 10 } = Route.useSearch()
      const rowIndex = info.row.index
      return (page - 1) * limit + rowIndex + 1
    },
  }),
  columnHelper.accessor('orderId', {
    header: 'Order Number',
    cell: (info) => (
      <span className="font-medium text-primary">{info.getValue() || '-'}</span>
    ),
  }),

  columnHelper.accessor('userId.mobile', {
    header: 'Phone',
    cell: (info) => info.getValue() || '-',
  }),

  columnHelper.accessor('totalAmount', {
    header: 'Total Amount',
    cell: (info) => `₹${info.getValue()?.toFixed(2) || '0.00'}`,
  }),

  columnHelper.accessor('orderStatus', {
    header: 'Order Status',
    cell: (info) => {
      const status = info.getValue()
      return (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}
        >
          {status?.charAt(0)?.toUpperCase() + status?.slice(1)}
        </span>
      )
    },
  }),

  columnHelper.accessor('paymentStatus', {
    header: 'Payment Status',
    cell: (info) => info.getValue() || '-',
  }),
  columnHelper.accessor('shipmentId.status', {
    header: 'Shipment Status',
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
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: (info) => {
      const orderId = info.row.original._id
      const navigate = useNavigate({ from: '/orders' })
      return (
        <Button
          // variant="outline"
          size="sm"
          onClick={() => navigate({ to: `/orders/${orderId}` })}
          className="flex items-center gap-1 bg-transparent text-primary hover:bg-transparent hover:text-primary cursor-pointer"
        >
          <Eye className="h-4 w-4" />
          {/* View */}
        </Button>
      )
    },
  }),
]

export const Route = createFileRoute('/orders/')({
  component: RouteComponent,
  validateSearch: orderSearchSchema,
  staticData: {
    title: 'Orders',
  },
})

function RouteComponent() {
  const navigate = useNavigate({ from: '/orders' })
  const searchParams = Route.useSearch()
  const { page, limit, keyword, status, paymentStatus } = searchParams

  const [searchInput, setSearchInput] = useState(keyword || '')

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

  const { data, isLoading, error } = useQuery<OrdersResponse>({
    queryKey: ['orders', page, limit, keyword, status, paymentStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      if (keyword) params.append('q', keyword)
      if (status) params.append('status', status)
      if (paymentStatus) params.append('paymentStatus', paymentStatus)

      const response = await _axios.get(`/admin/orders?${params}`)
      return response.data
    },
  })

  const handlePageChange = (newPage: number) => {
    navigate({ search: (prev) => ({ ...prev, page: newPage }) })
  }

  const handleLimitChange = (newLimit: number) => {
    navigate({ search: (prev) => ({ ...prev, page: 1, limit: newLimit }) })
  }

  const handleStatusChange = (value: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: 1,
        status: value === 'all' ? undefined : value,
      }),
    })
  }

  const handlePaymentStatusChange = (value: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: 1,
        paymentStatus: value === 'all' ? undefined : value,
      }),
    })
  }

  const clearFilters = () => {
    setSearchInput('')
    navigate({
      search: () => ({ page: 1, limit }),
    })
  }

  const hasActiveFilters = keyword || status || paymentStatus

  const table = useReactTable({
    data: data?.orders || [],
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
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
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

            <Select value={status || ''} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-9 w-full sm:w-[160px]">
                <SelectValue placeholder="Order Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {/* <Select
              value={paymentStatus || 'all'}
              onValueChange={handlePaymentStatusChange}
            >
              <SelectTrigger className="h-9 w-full sm:w-[160px]">
                <SelectValue placeholder="Payment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select> */}

            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="h-9 cursor-pointer"
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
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
                        onClick={header.column.getToggleSortingHandler()}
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
    </div>
  )
}
