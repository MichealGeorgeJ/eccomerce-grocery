// src/routes/brands.tsx
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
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
import { ChevronDown, ChevronUp, Edit, Plus, Search, X, Trash } from 'lucide-react'
import { useState, useEffect } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'

type Brand = {
  _id: string
  name: string
  description: string
  logo?: string
  active: boolean
  isDeleted: boolean
  productCount: number
  createdAt: string
  updatedAt: string
  __v: number
}

type BrandsResponse = {
  message: string
  status: string
  data: Brand[]
  total: number
  page: number
  limit: number
}

const brandSearchSchema = z.object({
  page: z.number().default(1),
  limit: z.number().default(10),
  keyword: z.string().optional(),
  active: z.boolean().optional(),
})

// Custom hook for toggling brand status
function useToggleBrandStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: string }) =>
      _axios.patch(`/admin/brands/toggle-status/${id}`),

    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: ['brands'] })

      const previousBrands = queryClient.getQueryData<BrandsResponse>(['brands'])

      queryClient.setQueryData(['brands'], (old: BrandsResponse | undefined): BrandsResponse => {
        if (!old?.data) return old!
        return {
          ...old,
          data: old.data.map((brand) =>
            brand._id === id ? { ...brand, active: !brand.active } : brand
          ),
        }
      })

      return { previousBrands }
    },

    onError: (err, { id }, context) => {
      queryClient.setQueryData(['brands'], context?.previousBrands)
      toast.error('Failed to update brand status')
      console.error('Toggle error:', err)
    },

    onSuccess: (data) => {
      toast.success(data.data.message ?? 'Brand status updated')
      queryClient.invalidateQueries({ queryKey: ['brands'] })
    },
  })
}

function useDeleteBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string }) =>
      _axios.delete(`/admin/brands/${id}`),

    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: ['brands'] })

      const previousBrands = queryClient.getQueryData<BrandsResponse>(['brands'])

      queryClient.setQueryData(['brands'], (old: BrandsResponse | undefined): BrandsResponse => {
        if (!old?.data) return old!
        return {
          ...old,
          data: old.data.filter((brand) => brand._id !== id),
        }
      })

      return { previousBrands }
    },

    onError: (err, { id }, context) => {
      queryClient.setQueryData(['brands'], context?.previousBrands)
      toast.error('Failed to delete brand')
      console.error('Delete error:', err)
    },

    onSuccess: (data) => {
      toast.success(data.data.message ?? 'Brand deleted successfully')
      queryClient.invalidateQueries({ queryKey: ['brands'] })
    },
  })
}

const columnHelper = createColumnHelper<Brand>()

const columns = [
  columnHelper.display({
    id: 'S.No',
    header: 'S.No',
    cell: (info) => {
      const { page = 1, limit = 10 } = Route.useSearch()
      const rowIndex = info.row.index
      return ((page - 1) * limit) + rowIndex + 1
    },
  }),
  columnHelper.accessor('name', {
    header: 'Brand Name',
    cell: info => info.getValue() || '-',
  }),
  columnHelper.accessor('description', {
    header: 'Description',
    cell: info => (
      <div className="max-w-xs truncate" title={info.getValue()}>
        {info.getValue() || '-'}
      </div>
    ),
  }),
  columnHelper.accessor('logo', {
    header: 'Logo',
    cell: (info) => {
      const logo = info.getValue()
      return logo ? (
        <img
          src={logo}
          alt="Logo"
          className="h-10 w-10 object-contain rounded border"
        />
      ) : (
        <div className="h-10 w-10 bg-gray-100 border rounded flex items-center justify-center text-xs text-gray-400">
          No Logo
        </div>
      )
    },
  }),
  columnHelper.accessor('productCount', {
    header: 'Products',
    cell: info => info.getValue() ?? 0,
  }),
  columnHelper.accessor('active', {
    id: 'active',
    header: 'Status',
    cell: (info) => {
      const active = info.getValue()
      return (
        <span
          className={`text-sm font-medium ${active ? 'text-primary' : 'text-destructive'}`}
        >
          {active ? 'Active' : 'Inactive'}
        </span>
      )
    },
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => {
      const brand = row.original;
      const toggleMutation = useToggleBrandStatus();
      const deleteMutation = useDeleteBrand();

      const isToggling = toggleMutation.isPending;
      const isDeleting = deleteMutation.isPending;

      return (
        <div className="flex items-center gap-2">
          {/* Toggle Switch with Spinner */}
          <div className="relative">
            <Switch
              checked={brand.active}
              disabled={isToggling || isDeleting}
              onCheckedChange={() => toggleMutation.mutate({ id: brand._id })}
              className={`
                data-[state=checked]:bg-primary cursor-pointer
                ${isToggling || isDeleting ? 'opacity-50' : ''}
              `}
            />
            {isToggling && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          {/* Edit Button */}
          <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Edit brand">
            <Link to="/brands/$id" params={{ id: brand._id }}>
              <Edit className="h-4 w-4" />
            </Link>
          </Button>

          {/* Delete Button with Spinner */}
          <div className="relative">
            <Button
              onClick={() => deleteMutation.mutate({ id: brand._id })}
              variant="ghost"
              size="icon"
              className="h-8 w-8 cursor-pointer"
              title="Delete brand"
              disabled={isDeleting || isToggling}
            >
              {isDeleting ? (
                <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Trash className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      );
    },
  }),
]

export const Route = createFileRoute('/brands/')({
  component: RouteComponent,
  validateSearch: brandSearchSchema,
  staticData: {
    title: 'Brands',
  },
})

function RouteComponent() {
  const navigate = useNavigate({ from: '/brands' })
  const searchParams = Route.useSearch()
  const { page, limit, keyword, active } = searchParams

  const [searchInput, setSearchInput] = useState(keyword || '')

  // Debounce search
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

  // Sync search input
  useEffect(() => {
    setSearchInput(keyword || '')
  }, [keyword])

  const { data, isLoading, error } = useQuery<BrandsResponse>({
    queryKey: ['brands', page, limit, keyword, active],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      if (keyword) params.append('q', keyword)
      if (active !== undefined) params.append('active', active.toString())

      const response = await _axios.get(`/admin/brands?${params}`)
      return response.data
    },
  })

  const handlePageChange = (newPage: number) => {
    navigate({ search: (prev) => ({ ...prev, page: newPage }) })
  }

  const handleLimitChange = (newLimit: number) => {
    navigate({ search: (prev) => ({ ...prev, page: 1, limit: newLimit }) })
  }

  const handleCreateNewBrand = () => {
    navigate({ to: '/brands/$id', params: { id: 'new' } })
  }

  const handleStatusChange = (value: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: 1,
        active: value === 'all' ? undefined : value === 'true',
      }),
    })
  }

  const clearFilters = () => {
    setSearchInput('')
    navigate({
      search: () => ({ page: 1, limit }),
    })
  }

  const hasActiveFilters = keyword || active !== undefined

  const table = useReactTable({
    data: data?.data || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  if (error) {
    return (
      <div className="p-6 text-center">
        <div className="text-red-500 text-lg">Error loading brands</div>
        <div className="text-sm text-muted-foreground mt-2">
          {(error as Error).message}
        </div>
        <Button variant="outline" onClick={() => window.location.reload()} className="mt-4">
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
      {/* Header */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:justify-between sm:items-center">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search brands..."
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

            {/* Status Filter */}
            <Select
              value={active === undefined ? 'all' : active.toString()}
              onValueChange={handleStatusChange}
            >
              <SelectTrigger className="h-9 w-full sm:w-[160px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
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

          {/* New Brand Button */}
          <Button className="cursor-pointer h-9" onClick={handleCreateNewBrand}>
            <Plus className="h-4 w-4 mr-2" />
            New Brand
          </Button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton columnsCount={columns.length} rowsCount={limit} />
      ) : (
        <div className="bg-white rounded-sm shadow-none border mt-5">
          <div className="rounded-sm overflow-auto min-h-[70dvh] max-h-[70dvh]">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th
                        key={header.id}
                        className="group px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <div className="flex items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && (
                            <span className={`transition-opacity ${header.column.getIsSorted() ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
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
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-12 text-center text-gray-500">
                      No brands found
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