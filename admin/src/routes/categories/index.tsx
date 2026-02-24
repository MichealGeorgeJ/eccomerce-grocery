// src/routes/categories.tsx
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
import { useState, useEffect, useMemo } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'

type Category = {
  _id: string
  name: string
  slug: string
  description: string
  order: number
  active: boolean
  isDeleted: boolean
  attributes: {
    gender: 'WOMEN' | 'MEN' | 'KIDS' | 'LUXE' | 'Find Store'
    ageGroup: 'adult' | 'teen' | 'child' | 'infant'
    season: string[]
  }
  createdAt: string
  updatedAt: string
}


type CategoriesResponse = {
  message: string
  status: string
  data: Category[]
  total: number
  page: number
  limit: number
}

const categorySearchSchema = z.object({
  page: z.coerce.number().default(1),
  limit: z.coerce.number().default(10),
  q: z.string().optional(),
  active: z.boolean().optional(),
})

function useToggleCategoryStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string }) =>
      _axios.patch(`/admin/categories/toggle-status/${id}`),
    onMutate: async ({ id }) => {
      await qc.cancelQueries({ queryKey: ['categories'] })
      const prev = qc.getQueryData<CategoriesResponse>(['categories'])
      qc.setQueryData(['categories'], (old?: CategoriesResponse) => {
        if (!old?.data) return old!
        return {
          ...old,
          data: old.data.map((c) =>
            c._id === id ? { ...c, active: !c.active } : c
          ),
        }
      })
      return { prev }
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(['categories'], ctx?.prev)
      toast.error('Failed to toggle status')
    },
    onSuccess: () => {
      toast.success('Status updated')
      qc.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}

function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string }) => _axios.delete(`/admin/categories/${id}`),
    onMutate: async ({ id }) => {
      await qc.cancelQueries({ queryKey: ['categories'] })
      const prev = qc.getQueryData<CategoriesResponse>(['categories'])
      qc.setQueryData(['categories'], (old?: CategoriesResponse) => {
        if (!old?.data) return old!
        return {
          ...old,
          data: old.data.filter((c) => c._id !== id),
          total: old.total - 1,
        }
      })
      return { prev }
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(['categories'], ctx?.prev)
      toast.error('Failed to delete category')
    },
    onSuccess: () => {
      toast.success('Category deleted')
      qc.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}

const columnHelper = createColumnHelper<Category>()
const columns = [
  columnHelper.display({
    id: 'S.No',
    header: 'S.No',
    cell: (info) => {
      const { page = 1, limit = 10 } = Route.useSearch()
      return (page - 1) * limit + info.row.index + 1
    },
  }),
  columnHelper.accessor('name', {
    header: 'Name',
    cell: (i) => i.getValue() || '-',
  }),
  columnHelper.accessor('slug', {
    header: 'Slug',
    cell: (i) => i.getValue() || '-',
  }),
  columnHelper.accessor('description', {
    header: 'Description',
    cell: (i) => (
      <div className="max-w-xs truncate" title={i.getValue()}>
        {i.getValue() || '-'}
      </div>
    ),
  }),
  columnHelper.accessor('order', {
    header: 'Order',
    cell: (i) => i.getValue() ?? 0,
  }),
  columnHelper.accessor('active', {
    header: 'Status',
    cell: (i) => (
      <span
        className={`text-sm font-medium ${
          i.getValue() ? 'text-primary' : 'text-destructive'
        }`}
      >
        {i.getValue() ? 'Active' : 'Inactive'}
      </span>
    ),
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => {
      const cat = row.original
      const toggle = useToggleCategoryStatus()
      const del = useDeleteCategory()
      return (
        <div className="flex items-center gap-2">
          <div className="relative">
            <Switch
              checked={cat.active}
              disabled={toggle.isPending || del.isPending}
              onCheckedChange={() => toggle.mutate({ id: cat._id })}
              className={`data-[state=checked]:bg-primary ${
                toggle.isPending || del.isPending ? 'opacity-50' : ''
              }`}
            />
            {toggle.isPending && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>

          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
            <Link to="/categories/$id" params={{ id: cat._id }}>
              <Edit className="h-4 w-4" />
            </Link>
          </Button>

          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={del.isPending || toggle.isPending}
              onClick={() => del.mutate({ id: cat._id })}
            >
              {del.isPending ? (
                <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" />
              ) : (
                <Trash className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      )
    },
  }),
]

export const Route = createFileRoute('/categories/')({
  component: RouteComponent,
  validateSearch: categorySearchSchema,
  staticData: { title: 'Categories' },
})

function RouteComponent() {
  const navigate = useNavigate({ from: '/categories' })
  const { page, limit, q, active } = Route.useSearch()

  const [searchInput, setSearchInput] = useState(q ?? '')
  const [statusFilter, setStatusFilter] = useState<undefined | boolean>(active)

  useEffect(() => {
    const id = setTimeout(() => {
      navigate({
        search: (prev) => ({
          ...prev,
          page: 1,
          q: searchInput || undefined,
          active: prev.active === undefined ? undefined : prev.active
        }),
      })
    }, 400)
    return () => clearTimeout(id)
  }, [searchInput, navigate])

  useEffect(() => setSearchInput(q ?? ''), [q])
  useEffect(() => setStatusFilter(active), [active])

  useEffect(() => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: 1,
        active: statusFilter === undefined ? undefined : statusFilter,
      }),
    })
  }, [statusFilter, navigate])

  const { data, isLoading, error } = useQuery<CategoriesResponse>({
    queryKey: ['categories', page, limit, q, active],
    queryFn: async () => {
      const p = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      if (q) p.append('q', q)
      if (active !== undefined) p.append('active', String(active))
      const res = await _axios.get(`/admin/categories?${p}`)
      return res.data
    },
  })

  const handlePageChange = (p: number) =>
    navigate({ search: (prev) => ({ ...prev, page: p }) })
  const handleLimitChange = (l: number) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, limit: l }) })
  const handleCreate = () => navigate({ to: '/categories/$id', params: { id: 'new' } })

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  if (error)
    return (
      <div className="p-6 text-center">
        <div className="text-red-500 text-lg">Error loading categories</div>
        <div className="text-sm text-muted-foreground mt-2">
          {(error as Error).message}
        </div>
        <Button variant="outline" onClick={() => window.location.reload()} className="mt-4">
          Retry
        </Button>
      </div>
    )

  const totalItems = data?.total ?? 0
  const totalPages = Math.ceil(totalItems / limit)
  const itemsPerPage = data?.limit ?? limit

  const activeFilterCount = useMemo(() => {
    let c = 0
    if (q) c++
    if (active !== undefined) c++
    return c
  }, [q, active])

  return (
    <div className="mx-auto p-2">
      <div className="flex flex-col sm:flex-row gap-3 mb-4 sm:justify-between sm:items-center">
        <div className="flex gap-2 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search categories..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10 h-9"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative">
            <Select
              value={statusFilter === undefined ? 'any' : String(statusFilter)}
              onValueChange={(v) =>
                setStatusFilter(v === 'any' ? undefined : v === 'true')
              }
            >
              <SelectTrigger className="w-32 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">All</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>

            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-medium">
                {activeFilterCount}
              </span>
            )}
          </div>
        </div>

        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          New Category
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton columnsCount={columns.length} rowsCount={limit} />
      ) : (
        <div className="bg-white rounded-sm border mt-5">
          <div className="overflow-auto min-h-[70dvh] max-h-[70dvh] scroll-bar-thin">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                {table.getHeaderGroups().map((g) => (
                  <tr key={g.id}>
                    {g.headers.map((h) => (
                      <th
                        key={h.id}
                        className="group px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        <div className="flex items-center gap-1">
                          {flexRender(
                            h.column.columnDef.header,
                            h.getContext()
                          )}
                          {h.column.getCanSort() && (
                            <span
                              className={`transition-opacity ${
                                h.column.getIsSorted()
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {h.column.getIsSorted() === 'asc' ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : h.column.getIsSorted() === 'desc' ? (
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
                {table.getRowModel().rows.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    {r.getVisibleCells().map((c) => (
                      <td
                        key={c.id}
                        className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                      >
                        {flexRender(c.column.columnDef.cell, c.getContext())}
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
                      No categories found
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