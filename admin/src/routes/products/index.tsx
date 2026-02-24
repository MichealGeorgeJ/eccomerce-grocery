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
import { ChevronDown, ChevronUp, Edit, Eye, Plus, Star, Search, X, Filter } from 'lucide-react'
import { useState, useEffect, useMemo } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { AlertDialogFooter, AlertDialogHeader } from '@/components/ui/alert-dialog'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'

type PrimaryVariant = {
  _id: string
  productId: string
  color: string
  size: string
  bustSize?: string
  bottomLength?: string
  stock: number
  priceDetails: {
    actualPrice: number
    offerPercentage: number
    strikeAmount: number
    price: number
  }
  images: string[]
  sku: string
  isActive: boolean
  isPrimary: boolean
  createdAt: string
  updatedAt: string
  __v: number
}

type Product = {
  _id: string
  productName: string
  productCode: string
  brandName: string
  category: string
  pattern: string
  description: string
  gst: number
  ratings: number
  isActive: boolean
  cancelOption: boolean
  returnAndRefund: boolean
  sizeChartImage: string | null
  createdAt: string
  updatedAt: string
  primaryVariant?: PrimaryVariant
}

type ProductsResponse = {
  message: string
  status: boolean
  data: Product[]
  page: number
  totalPages: number
  totalProducts: number
  limit: number
}

const productSearchSchema = z.object({
  page: z.number().default(1),
  limit: z.number().default(10),
  keyword: z.string().optional(),
  category: z.string().optional(),
  brandName: z.string().optional(),
  pattern: z.string().optional(),
  color: z.string().optional(),
  size: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
  minRating: z.number().optional(),
  cancelOption: z.boolean().optional(),
  returnAndRefund: z.boolean().optional(),
  isActive: z.boolean().optional(),
})

// Custom hook for toggling product status
function useToggleProductStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: string }) =>
      _axios.patch(`/admin/products/toggle-active/${id}`),
    
    onMutate: async ({ id }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['products'] })

      // Snapshot previous data
      const previousProducts = queryClient.getQueryData<ProductsResponse>(['products'])

      // Optimistically update ALL pages of the products list
      queryClient.setQueriesData(
        { 
          queryKey: ['products'],
          predicate: (query) => {
            // Only update queries that match the current filters
            const [, page, limit, keyword, filters] = query.queryKey
            return page === 1 && keyword === '' // Only update first page for simplicity
          }
        },
        (old: ProductsResponse | undefined): ProductsResponse => {
          if (!old?.data) return old!
          return {
            ...old,
            data: old.data.map((product) =>
              product._id === id 
                ? { ...product, isActive: !product.isActive }
                : product
            ),
          }
        }
      )

      // Return context for rollback
      return { previousProducts }
    },

    onError: (err, { id }, context) => {
      // Rollback on error
      queryClient.setQueryData(['products'], context?.previousProducts)
      toast.error('Failed to update product status')
      console.error('Toggle error:', err)
    },

    onSuccess: (data) => {
      console.log(data.data.message)
      toast.success(data.data.message ?? 'Product status updated successfully')
      // Invalidate all products queries to refetch fresh data
      queryClient.invalidateQueries({ 
        queryKey: ['products'],
        refetchType: 'active'
      })
    },
  })
}

const columnHelper = createColumnHelper<Product>()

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
  columnHelper.accessor('productName', {
    header: 'Product Name',
    cell: info => info.getValue() || '-',
  }),
  columnHelper.accessor('productCode', {
    header: 'Product Code',
    cell: info => info.getValue() || '-',
  }),
  columnHelper.accessor('category', {
    id: 'category',
    header: 'Category',
    cell: info => info.getValue() || '-',
  }),
  columnHelper.accessor('brandName', {
    header: 'Brand',
    cell: info => info.getValue() || '-',
  }),
  // columnHelper.accessor('pattern', {
  //   id: 'pattern',
  //   header: 'Pattern',
  //   cell: info => info.getValue() || '-',
  // }),
  columnHelper.accessor('gst', {
    id: 'gst',
    header: 'GST (%)',
    cell: info => (info.getValue() ? `${info.getValue()}%` : '0%'),
  }),
  // columnHelper.accessor('ratings', {
  //   id: 'ratings',
  //   header: 'Ratings',
  //   cell: (info) => {
  //     const rating = Number(info.getValue()) || 0
  //     const fullStars = Math.floor(rating)
  //     const decimal = rating - fullStars

  //     let partialFill = 0
  //     if (decimal >= 0.75) partialFill = 75
  //     else if (decimal >= 0.5) partialFill = 50
  //     else if (decimal >= 0.25) partialFill = 25

  //     return (
  //       <div className="flex items-center gap-1">
  //         {[...Array(fullStars)].map((_, i) => (
  //           <Star key={i} className="w-4 h-4 text-yellow-500 fill-yellow-500" />
  //         ))}
  //         {partialFill > 0 && (
  //           <div className="relative w-4 h-4">
  //             <Star className="absolute inset-0 w-4 h-4 text-gray-300" />
  //             <div 
  //               className="absolute inset-0 overflow-hidden" 
  //               style={{ width: `${partialFill}%` }}
  //             >
  //               <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
  //             </div>
  //           </div>
  //         )}
  //         {[...Array(5 - fullStars - (partialFill > 0 ? 1 : 0))].map((_, i) => (
  //           <Star 
  //             key={i + fullStars + (partialFill > 0 ? 1 : 0)} 
  //             className="w-4 h-4 text-gray-300" 
  //           />
  //         ))}
  //         <span className="ml-2 text-sm font-medium text-muted-foreground">
  //           {rating.toFixed(1)}
  //         </span>
  //       </div>
  //     )
  //   },
  // }),
  // columnHelper.accessor('cancelOption', {
  //   id: 'cancelOption',
  //   header: 'Cancel Option',
  //   cell: info => info.getValue() ? 'Yes' : 'No',
  // }),
  // columnHelper.accessor('returnAndRefund', {
  //   id: 'returnAndRefund',
  //   header: 'Return & Refund',
  //   cell: info => info.getValue() ? 'Yes' : 'No',
  // }),
  // FIXED STATUS TOGGLE COLUMN
columnHelper.accessor('isActive', {
  id: 'isActive',
  header: 'Status',
  cell: (info) => {
    const isActive = info.getValue() // boolean
    return (
      <span
        className={`
          text-sm font-medium
          ${isActive ? 'text-primary' : 'text-destructive'}
        `}
      >
        {isActive ? 'Active' : 'Inactive'}
      </span>
    )
  },
}),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => {
      const productId = row.original._id
            const product = row.original
      const toggleMutation = useToggleProductStatus()
      return (
        <div className="flex items-center gap-2">
                    <Switch
            checked={product.isActive}
            disabled={toggleMutation.isPending}
            onCheckedChange={() => {
              toggleMutation.mutate({ id: product._id })
            }}
            className={`
              data-[state=checked]:bg-primary 
              data-[state=checked]:border-primary
              cursor-pointer
              transition-colors
              ${toggleMutation.isPending ? 'opacity-50' : ''}
            `}
          />
          <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="View variants">
            <Link to="/products/$id/variants" params={{ id: productId }}>
              <Eye className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Edit product">
            <Link to="/products/$id" params={{ id: productId }}>
              <Edit className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )
    },
  }),
]

export const Route = createFileRoute('/products/')({
  component: RouteComponent,
  validateSearch: productSearchSchema,
  staticData: {
    title: 'Products',
  },
})

function RouteComponent() {
  const navigate = useNavigate({ from: '/products' })
  const searchParams = Route.useSearch()
  const { page, limit, keyword, ...otherFilters } = searchParams

  const [showFilters, setShowFilters] = useState(false)
  const [searchInput, setSearchInput] = useState(keyword || '')
  const [localFilters, setLocalFilters] = useState(otherFilters)

  // Debounce search input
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

  // Sync search input with URL
  useEffect(() => {
    setSearchInput(keyword || '')
  }, [keyword])

  const { data, isLoading, error } = useQuery<ProductsResponse>({
    queryKey: ['products', page, limit, keyword, otherFilters],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      
      if (keyword) params.append('keyword', keyword)
      
      Object.entries(otherFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await _axios.get(`/admin/products?${params}`)
      return response.data
    },
  })

  const handlePageChange = (newPage: number) => {
    navigate({ search: (prev) => ({ ...prev, page: newPage }) })
  }

  const handleLimitChange = (newLimit: number) => {
    navigate({ search: (prev) => ({ ...prev, page: 1, limit: newLimit }) })
  }

  const handleCreateNewProduct = () => {
    navigate({ to: '/products/$id', params: { id: 'new' } })
  }

  const applyFilters = () => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: 1,
        ...localFilters,
      }),
    })
    setShowFilters(false)
  }

  const clearFilters = () => {
    setLocalFilters({})
    navigate({
      search: () => ({ page: 1, limit }),
    })
    setShowFilters(false)
  }

  const activeFilterCount = useMemo(() => 
    Object.values(otherFilters).filter(v => v !== undefined && v !== null && v !== '').length,
    [otherFilters]
  )

  const table = useReactTable({
    data: data?.data || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  if (error) {
    return (
      <div className="p-6 text-center">
        <div className="text-red-500 text-lg">Error loading products</div>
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

  const totalItems = data?.totalProducts || 0
  const totalPages = data?.totalPages || 1
  const itemsPerPage = data?.limit || limit

  return (
    <div className="mx-auto p-2">
      {/* Header with Search and Actions */}
      <div className="flex flex-col justify-start sm:flex-row gap-3 mb-4 sm:justify-between sm:items-center">
        {/* Search Bar + Filters */}
        <div className="relative flex gap-2 ">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search products..."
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
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="h-9 relative cursor-pointer"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-medium">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button className='cursor-pointer' onClick={handleCreateNewProduct}>
            <Plus className="h-4 w-4 mr-2" />
            New Product
          </Button>
        </div>
      </div>

      {/* Filters Dialog */}
      <Dialog open={showFilters} onOpenChange={setShowFilters}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-sm">
          <AlertDialogHeader>
            <DialogTitle>Advanced Filters</DialogTitle>
          </AlertDialogHeader>

          <div className="py-4">
            {activeFilterCount > 0 && (
              <div className="flex justify-end mb-4">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={clearFilters} 
                  className="h-8 cursor-pointer"
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear All ({activeFilterCount})
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Category */}
              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-xs">Category</Label>
                <Input
                  id="category"
                  placeholder="e.g., Dress"
                  value={localFilters.category || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, category: e.target.value })}
                  className="h-9 rounded-[4px]"
                />
              </div>

              {/* Brand */}
              <div className="space-y-1.5">
                <Label htmlFor="brandName" className="text-xs">Brand</Label>
                <Input
                  id="brandName"
                  placeholder="Brand name"
                  value={localFilters.brandName || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, brandName: e.target.value })}
                  className="h-9 rounded-[4px]"
                />
              </div>

              {/* Pattern */}
              {/* <div className="space-y-1.5">
                <Label htmlFor="pattern" className="text-xs">Pattern</Label>
                <Input
                  id="pattern"
                  placeholder="Pattern"
                  value={localFilters.pattern || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, pattern: e.target.value })}
                  className="h-9 rounded-[4px]"
                />
              </div> */}

              {/* Min Rating */}
              {/* <div className="space-y-1.5">
                <Label htmlFor="minRating" className="text-xs">Rating</Label>
                <Select
                  value={localFilters.minRating?.toString() || 'any'}
                  onValueChange={(value) => 
                    setLocalFilters({ 
                      ...localFilters, 
                      minRating: value === 'any' ? undefined : Number(value) 
                    })
                  }
                >
                  <SelectTrigger id="minRating" className="h-9 rounded-[4px] w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="1">0+ ⭐</SelectItem>
                    <SelectItem value="2">1+ ⭐</SelectItem>
                    <SelectItem value="3">2+ ⭐</SelectItem>
                    <SelectItem value="4">3+ ⭐</SelectItem>
                    <SelectItem value="5">4+ ⭐</SelectItem>
                  </SelectContent>
                </Select>
              </div> */}

              {/* Cancel Option */}
              {/* <div className="space-y-1.5">
                <Label htmlFor="cancelOption" className="text-xs">Cancel Option</Label>
                <Select
                  value={localFilters.cancelOption === undefined ? 'any' : localFilters.cancelOption.toString()}
                  onValueChange={(value) => 
                    setLocalFilters({ 
                      ...localFilters, 
                      cancelOption: value === 'any' ? undefined : value === 'true' 
                    })
                  }
                >
                  <SelectTrigger id="cancelOption" className="h-9 rounded-[4px] w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="true">Yes</SelectItem>
                    <SelectItem value="false">No</SelectItem>
                  </SelectContent>
                </Select>
              </div> */}

              {/* Active Status */}
              <div className="space-y-1.5">
                <Label htmlFor="isActive" className="text-xs">Status</Label>
                <Select
                  value={localFilters.isActive === undefined ? 'any' : localFilters.isActive.toString()}
                  onValueChange={(value) => 
                    setLocalFilters({ 
                      ...localFilters, 
                      isActive: value === 'any' ? undefined : value === 'true' 
                    })
                  }
                >
                  <SelectTrigger id="isActive" className="h-9 rounded-[4px] w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <AlertDialogFooter>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowFilters(false)}
              className="h-9 cursor-pointer"
            >
              Cancel
            </Button>
            <Button size="sm" onClick={applyFilters} className="h-9 cursor-pointer">
              Apply Filters
            </Button>
          </AlertDialogFooter>
        </DialogContent>
      </Dialog>

      {/* Table */}
      {isLoading ? (
        <TableSkeleton columnsCount={columns.length} rowsCount={limit} />
      ) : (
        <div className="bg-white rounded-sm shadow-none border mt-5">
          <div className="rounded-sm overflow-auto min-h-[70dvh] max-h-[70dvh]">
            <table className="min-w-full divide-y divide-gray-200 relative rounded-sm">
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
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {
                                      header.column.getCanSort() &&                <span className={`transition-opacity ${
                            header.column.getIsSorted() ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}>
                            {header.column.getIsSorted() === 'asc' ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-400" />
                            )}
                          </span>
                          }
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
                      No products found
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