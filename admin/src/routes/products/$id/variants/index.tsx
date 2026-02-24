// src/routes/products.$id.variants.tsx
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { _axios } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Pagination } from '@/components/Pagination'
import TableSkeleton from '@/components/skeletons/TableSkelton'
import { SingleSelectWithAdd } from '@/components/ui/SingleSelectWithAdd'
import { HexColorPicker } from 'react-colorful'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import {
  Plus,
  Eye,
  Edit,
  Copy,
  Trash2,
  Upload,
  X,
  Star,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { ProductDetailSkeleton } from '@/components/skeletons/ProductDetailSkeleton'

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface PriceDetails {
  actualPrice: string | number
  strikeAmount: string | number
  price: string | number
  offerPercentage?: string | number
}

interface Variant {
  _id: string
  color: string
  size: string
  stock: number
  weight: number
  bustSize?: number
  bottomLength?: number
  sku: string
  priceDetails: PriceDetails
  images: string[]
  isPrimary: boolean
}

interface Product {
  _id: string
  brandName: string
  productName: string
  productCode: string
  gst: number
  category?: string
  pattern?: string
  description?: string
  ratings?: number
  active: boolean
  cancelOption: boolean
  returnAndRefund: boolean
}

interface EditingVariant {
  _id: string
  color: string
  size: string
  stock: string | number
  weight: string | number
  bustSize?: string | number
  bottomLength?: string | number
  sku: string
  priceDetails: PriceDetails
  isPrimary: boolean
  images: File[]
  existingImages?: string[]
}

interface VariantsResponse {
  product: Product
  variants: Variant[]
  pagination: {
    page: number
    limit: number
    totalVariants: number
    totalPages: number
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Search Schema
// ─────────────────────────────────────────────────────────────────────────────
const variantSearchSchema = z.object({
  page: z.number().default(1),
  limit: z.number().default(10),
  mode: z.string().optional(),
})

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const baseSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']
const PRESET_COLORS = [
  '#000000',
  '#FFFFFF',
  '#FF0000',
  '#00FF00',
  '#0000FF',
  '#FFFF00',
  '#FF00FF',
  '#00FFFF',
  '#FFA500',
  '#800080',
  '#FFC0CB',
  '#A52A2A',
  '#808080',
  '#008000',
  '#000080',
]

// ─────────────────────────────────────────────────────────────────────────────
// Route
// ─────────────────────────────────────────────────────────────────────────────
export const Route = createFileRoute('/products/$id/variants/')({
  validateSearch: variantSearchSchema,
  component: VariantListPage,
  staticData: { title: 'Variant List' },
})

function VariantListPage() {
  const { id } = Route.useParams()
  const { page = 1, limit = 10, mode } = Route.useSearch()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ─────────────────────────────────────────────────────────────────────────
  // Fetch Data
  // ─────────────────────────────────────────────────────────────────────────
  const { data, isLoading } = useQuery<VariantsResponse>({
    queryKey: ['product-variants', id, page, limit],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      const res = await _axios.get(`/admin/products/${id}?${params}`)
      return res.data.data
    },
    enabled: !!id,
  })

  const product = data?.product
  const variants = data?.variants ?? []
  const pagination = data?.pagination

  // ─────────────────────────────────────────────────────────────────────────
  // Modal & Editing State
  // ─────────────────────────────────────────────────────────────────────────
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editing, setEditing] = useState<EditingVariant | null>(null)
  const [imageModalOpen, setImageModalOpen] = useState(false)
  const [carouselImages, setCarouselImages] = useState<string[]>([])

  // Color Picker
  const [colorPickerOpen, setColorPickerOpen] = useState(false)
  const [tempHex, setTempHex] = useState('')
  const [copied, setCopied] = useState(false)

  // Validation
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({})

  // Delete Dialogs
  const [deleteVariantDialog, setDeleteVariantDialog] = useState({
    open: false,
    variantId: '',
  })
  const [deleteImageDialog, setDeleteImageDialog] = useState({
    open: false,
    url: '',
    variantId: '',
    index: -1,
  })

  // Sync tempHex
  useEffect(() => {
    if (editing?.color) setTempHex(editing.color)
  }, [editing?.color])

  useEffect(() => {
    if (copied) setTimeout(() => setCopied(false), 1500)
  }, [copied])

  // ─────────────────────────────────────────────────────────────────────────
  // Mutations
  // ─────────────────────────────────────────────────────────────────────────
  const saveMut = useMutation({
    mutationFn: async (v: EditingVariant) => {
      const fd = new FormData()
      fd.append(
        'variant',
        JSON.stringify({
          color: v.color,
          size: v.size,
          stock: v.stock,
          weight: v.weight,
          bustSize: v.bustSize ?? null,
          bottomLength: v.bottomLength ?? null,
          sku: v.sku.toUpperCase(),
          priceDetails: v.priceDetails,
          isPrimary: v.isPrimary,
        }),
      )
      v.images.forEach((f) => fd.append('files', f))
      fd.append('keepImages', JSON.stringify(v.existingImages || []))

      const isNew = v._id.startsWith('temp-')
      const url = isNew
        ? `/admin/products/add-variant/${id}`
        : `/admin/products/update-variant/${id}/${v._id}`

      return await (isNew ? _axios.post : _axios.put)(url, fd)
    },
    onSuccess: () => {
      toast.success(
        editing?._id.startsWith('temp-')
          ? 'Variant created'
          : 'Variant updated',
      )
      navigate({
        search: (prev) => {
          const { mode, ...rest } = prev
          return rest
        },
      })
      queryClient.invalidateQueries({ queryKey: ['product-variants', id] })
      setEditModalOpen(false)
      setEditing(null)
      setValidationErrors({})
    },
    onError: (e: any) => toast.error(e.message || 'Failed'),
  })

  const deleteMut = useMutation({
    mutationFn: (variantId: string) =>
      _axios.delete(`/admin/products/delete-variant/${id}/${variantId}`),
    onSuccess: () => {
      toast.success('Variant deleted')
      queryClient.invalidateQueries({ queryKey: ['product-variants', id] })
      setDeleteVariantDialog({ open: false, variantId: '' })
    },
  })

  const deleteImageMut = useMutation({
    mutationFn: ({ variantId, key }: { variantId: string; key: string }) =>
      _axios.delete(
        `/admin/products/variant-image/${id}/${variantId}?key=${encodeURIComponent(key)}`,
      ),
    onSuccess: () => {
      toast.success('Image deleted')
      queryClient.invalidateQueries({ queryKey: ['product-variants', id] })
      setDeleteImageDialog({ open: false, url: '', variantId: '', index: -1 })
    },
  })

  // ─────────────────────────────────────────────────────────────────────────
  // Handlers
  // ─────────────────────────────────────────────────────────────────────────
  const startNew = () => {
    setEditing({
      _id: `temp-${Date.now()}`,
      color: '',
      size: '',
      stock: '',
      weight: '',
      sku: '',
      bustSize: '',
      bottomLength: '',
      priceDetails: { actualPrice: '', strikeAmount: '', price: '' },
      isPrimary: false,
      images: [],
      existingImages: [],
    })
    setEditModalOpen(true)
    setValidationErrors({})
  }

  const startEdit = (v: Variant) => {
    setEditing({
      ...v,
      stock: v.stock.toString(),
      weight: v.weight.toString(),
      bustSize: v.bustSize ?? '',
      bottomLength: v.bottomLength ?? '',
      images: [],
      existingImages: v.images,
      priceDetails: { ...v.priceDetails },
    })
    setEditModalOpen(true)
    setValidationErrors({})
  }

  const startClone = (v: Variant) => {
    setEditing({
      _id: `temp-${Date.now()}`,
      color: v.color,
      size: v.size,
      stock: v.stock,
      weight: v.weight,
      bustSize: v.bustSize ?? '',
      bottomLength: v.bottomLength ?? '',
      sku: `${v.sku}-COPY`,
      priceDetails: { ...v.priceDetails },
      isPrimary: false,
      images: [],
      existingImages: [...v.images], // Clone existing images
    })
    setEditModalOpen(true)
    setValidationErrors({})
  }

  const openDeleteVariantDialog = (variantId: string) => {
    setDeleteVariantDialog({ open: true, variantId })
  }

  const confirmDeleteVariant = () =>
    deleteMut.mutate(deleteVariantDialog.variantId)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editing) return
    const files = Array.from(e.target.files || [])
    setEditing({ ...editing, images: [...editing.images, ...files] })
    e.target.value = ''
  }

  const removeNewImage = (i: number) => {
    if (!editing) return
    setEditing({
      ...editing,
      images: editing.images.filter((_, idx) => idx !== i),
    })
  }

  const removeExistingImage = (index: number) => {
    if (!editing) return
    setEditing({
      ...editing,
      existingImages: editing.existingImages?.filter((_, i) => i !== index),
    })
  }

  const openDeleteImageDialog = (
    url: string,
    variantId: string,
    index: number,
  ) => {
    setDeleteImageDialog({ open: true, url, variantId, index })
  }

  const confirmDeleteImage = () => {
    const key = deleteImageDialog.url.split('amazonaws.com/')[1]
    if (!key) return
    deleteImageMut.mutate(
      { variantId: deleteImageDialog.variantId, key },
      {
        onSuccess: () => {
          if (editing?._id === deleteImageDialog.variantId) {
            setEditing({
              ...editing!,
              existingImages: editing!.existingImages?.filter(
                (_, i) => i !== deleteImageDialog.index,
              ),
            })
          }
        },
      },
    )
  }

  const validateVariant = (v: EditingVariant): boolean => {
    const err: Record<string, string> = {}
    if (!v.color) err.color = 'Required'
    if (!v.size) err.size = 'Required'
    if (!v.sku) err.sku = 'Required'
    if (v.stock === '') err.stock = 'Required'
    if (v.weight === '') err.weight = 'Required'
    if (Number(v.stock) < 0) err.stock = 'Cannot be negative'
    if (Number(v.priceDetails.actualPrice) <= 0) err.actualPrice = 'Must be > 0'
    if (
      v.priceDetails.offerPercentage &&
      (Number(v.priceDetails.offerPercentage) < 0 ||
        Number(v.priceDetails.offerPercentage) > 100)
    ) {
      err.offerPercentage = '0–100'
    }
    if (
      v.bustSize !== undefined &&
      v.bustSize !== '' &&
      (isNaN(Number(v.bustSize)) || Number(v.bustSize) < 0)
    ) {
      err.bustSize = 'Must be ≥ 0'
    }
    if (
      v.bottomLength !== undefined &&
      v.bottomLength !== '' &&
      (isNaN(Number(v.bottomLength)) || Number(v.bottomLength) < 0)
    ) {
      err.bottomLength = 'Must be ≥ 0'
    }
    const totalImages = v.images.length + (v.existingImages?.length || 0)
    if (totalImages === 0) err.images = 'At least one image'
    setValidationErrors(err)
    return Object.keys(err).length === 0
  }

  const handleSave = () => {
    if (editing && validateVariant(editing)) saveMut.mutate(editing)
  }

  const openImageModal = (images: string[]) => {
    setCarouselImages(images)
    setImageModalOpen(true)
  }

  const handlePageChange = (newPage: number) => {
    navigate({
      search: (prev) => ({ ...prev, page: newPage }),
    })
  }

  const handleLimitChange = (newLimit: number) => {
    navigate({
      search: () => ({ page: 1, limit: newLimit }),
    })
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Table Columns
  // ─────────────────────────────────────────────────────────────────────────
  const columnHelper = createColumnHelper<Variant>()
  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'S.No',
        header: 'S.No',
        cell: (info) => {
          const rowIndex = info.row.index
          return (page - 1) * limit + rowIndex + 1
        },
      }),
      columnHelper.accessor('isPrimary', {
        header: 'Primary',
        cell: (info) => (info.getValue() ? 'Yes' : 'No'),
      }),
      columnHelper.display({
        id: 'color',
        header: 'Color',
        cell: ({ row }) => {
          const c = row.original.color
          return (
            <div className="flex items-center gap-2">
              <div
                className="h-6 w-6 rounded-full border border-gray-300"
                style={{ backgroundColor: c || '#ccc' }}
              />
              <span className="text-xs font-mono">{c || '-'}</span>
            </div>
          )
        },
      }),
      columnHelper.accessor('size', {
        header: 'Size',
        cell: (info) => info.getValue() || '-',
      }),
      columnHelper.accessor('bustSize', {
        header: 'Bust Size',
        cell: (info) => info.getValue() ?? '-',
      }),
      columnHelper.accessor('bottomLength', {
        header: 'Bottom Length',
        cell: (info) => info.getValue() ?? '-',
      }),
      columnHelper.accessor('sku', {
        header: 'SKU',
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('weight', {
        header: 'Weight',
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('stock', {
        header: 'Stock',
        cell: (info) => (
          <span
            className={
              info.getValue() > 0
                ? 'text-emerald-600 font-medium'
                : 'text-red-600'
            }
          >
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('priceDetails.actualPrice', {
        header: 'Actual Price',
        cell: ({ row }) => {
          const pd = row.original.priceDetails
          return (
            <div className="flex items-center gap-1">
              <span className="font-medium">₹{pd.actualPrice}</span>
            </div>
          )
        },
      }),
      columnHelper.accessor('priceDetails.offerPercentage', {
        header: 'Offer %',
        cell: ({ row }) => {
          const pd = row.original.priceDetails
          return (
            <span className="font-medium">{pd.offerPercentage ?? '-'}%</span>
          )
        },
      }),
      columnHelper.accessor('priceDetails.price', {
        header: 'Selling Price',
        cell: ({ row }) => {
          const pd = row.original.priceDetails
          return <span className="font-medium">₹{pd.price}</span>
        },
      }),
      columnHelper.display({
        id: 'images',
        header: 'Images',
        cell: ({ row }) => {
          const imgs = row.original.images
          return imgs.length > 0 ? (
            <div className="flex items-center gap-1">
              <img
                src={imgs[0]}
                alt=""
                className="h-10 w-10 object-cover rounded border"
              />
              <Badge variant="outline" className="text-xs">
                {imgs.length}
              </Badge>
            </div>
          ) : (
            <span className="text-gray-400 text-xs">—</span>
          )
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const v = row.original
          return (
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => openImageModal(v.images)}
                disabled={!v.images.length}
                className="h-8 w-8"
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => startEdit(v)}
                className="h-8 w-8"
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => startClone(v)}
                className="h-8 w-8"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => openDeleteVariantDialog(v._id)}
                className="h-8 w-8 text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )
        },
      }),
    ],
    [page, limit],
  )

  const table = useReactTable({
    data: variants,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  useEffect(() => {
    if (mode === 'add') {
      startNew()
    }
  }, [mode])

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="mt-5 mx-auto space-y-6">
      {isLoading && <ProductDetailSkeleton />}
      {product && (
        <div className="bg-white rounded-sm shadow-sm border border-gray-100 overflow-hidden">
          {/* Compact Header */}
          <div className="p-4 md:p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <h1 className="text-xl md:text-2xl font-bold text-gray-900 truncate">
                      {product.productName}
                    </h1>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {product.brandName} • {product.productCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded-full shrink-0">
                    <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                    <span className="text-xs font-semibold text-gray-700">
                      {product.ratings?.toFixed(1) || '0.0'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge
                    className={`text-xs py-0.5 px-2 ${product.active ? 'bg-emerald-500 text-white' : 'bg-gray-400 text-white'}`}
                  >
                    {product.active ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                  {product.cancelOption && (
                    <Badge
                      variant="outline"
                      className="text-xs py-0.5 px-2 text-green-700 border-green-700"
                    >
                      Cancellable
                    </Badge>
                  )}
                  {product.returnAndRefund && (
                    <Badge
                      variant="outline"
                      className="text-xs py-0.5 px-2 text-blue-700 border-blue-700"
                    >
                      Returns
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-3 pt-3 border-t border-gray-100">
              <div>
                <span className="text-xs text-gray-500">Category</span>
                <p className="font-medium text-sm capitalize truncate mt-0.5">
                  {product.category?.toLowerCase() || '—'}
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-500">Pattern</span>
                <p className="font-medium text-sm truncate mt-0.5">
                  {product.pattern || '—'}
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-500">GST</span>
                <p className="font-medium text-sm mt-0.5">{product.gst}%</p>
              </div>
              {product.description && (
                <div className="col-span-3 sm:col-span-3">
                  <span className="text-xs text-gray-500">Description</span>
                  <p className="text-sm text-gray-600 line-clamp-2 mt-0.5">
                    {product.description}
                  </p>
                </div>
              )}
            </div>

            {product.description && (
              <div className="sm:hidden mt-3 pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-500">Description</span>
                <p className="text-sm text-gray-600 line-clamp-2 mt-0.5">
                  {product.description}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Variants Table */}
      {isLoading ? (
        <TableSkeleton columnsCount={columns.length} rowsCount={limit} />
      ) : (
        <div className="bg-white rounded-sm shadow-none border">
          <div className="p-4 border-b flex justify-between items-center">
            <h2 className="text-xl font-semibold">
              Variants ({pagination?.totalVariants || 0})
            </h2>
            <Button onClick={startNew} size="sm" className="cursor-pointer">
              <Plus className="w-4 h-4 mr-1" /> Add Variant
            </Button>
          </div>

          <div className="overflow-auto min-h-[50dvh] max-h-[65dvh]">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => (
                      <th
                        key={h.id}
                        className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        <div className="flex items-center gap-1">
                          {flexRender(
                            h.column.columnDef.header,
                            h.getContext(),
                          )}
                          {h.column.getIsSorted() === 'asc' && (
                            <ChevronDown className="w-4 h-4" />
                          )}
                          {h.column.getIsSorted() === 'desc' && (
                            <ChevronUp className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3 text-sm">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="text-center py-12 text-gray-500"
                    >
                      No variants found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={page}
            totalPages={pagination?.totalPages || 1}
            totalItems={pagination?.totalVariants || 0}
            itemsPerPage={pagination?.limit || limit}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            className="p-4 bg-gray-50 border-t"
          />
        </div>
      )}

      {/* Edit/Add Variant Modal */}
      <Dialog
        open={editModalOpen}
        onOpenChange={(open) => {
          setEditModalOpen(open)
          if (!open)
            navigate({
              search: (prev) => {
                const { mode, ...rest } = prev
                return rest
              },
            })
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing?._id.startsWith('temp-')
                ? 'Add Variant'
                : 'Edit Variant'}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              {/* Primary */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isPrimary"
                  checked={editing.isPrimary}
                  onChange={(e) =>
                    setEditing({ ...editing, isPrimary: e.target.checked })
                  }
                  className="h-4 w-4 cursor-pointer"
                />
                <Label htmlFor="isPrimary" className="cursor-pointer">
                  Primary Variant
                </Label>
              </div>

              {/* Color */}
              <div className="flex flex-col gap-1">
                <Label>
                  Color <span className="text-red-600">*</span>
                </Label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setColorPickerOpen(!colorPickerOpen)}
                    className="w-full h-10 px-3 rounded-[4px] border flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded border shadow-sm"
                        style={{ backgroundColor: editing.color || '#ccc' }}
                      />
                      <span className="text-sm font-medium">
                        {editing.color || 'Select color'}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {editing.color || '#cccccc'}
                    </span>
                  </button>
                  {colorPickerOpen && (
                    <div className="absolute top-full left-0 mt-2 z-50 bg-white p-4 rounded-lg shadow-xl border w-72">
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setColorPickerOpen(false)}
                      />
                      <div className="relative z-50 space-y-4">
                        <HexColorPicker
                          color={tempHex}
                          onChange={(hex) => {
                            setTempHex(hex)
                            setEditing((p) => (p ? { ...p, color: hex } : p))
                          }}
                        />
                        <div className="grid grid-cols-8 gap-1">
                          {PRESET_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                setTempHex(c)
                                setEditing((p) => (p ? { ...p, color: c } : p))
                              }}
                              className="w-6 h-6 rounded border-2 border-gray-300 hover:border-primary cursor-pointer"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            HEX:
                          </span>
                          <input
                            type="text"
                            value={tempHex}
                            onChange={(e) => {
                              let v = e.target.value.toUpperCase()
                              if (!v.startsWith('#') && v) v = `#${v}`
                              if (
                                /^#?[0-9A-Fa-f]{0,6}$/.test(
                                  v.replace('#', ''),
                                ) ||
                                v === '#'
                              ) {
                                setTempHex(v)
                                if (v.length === 7)
                                  setEditing((p) =>
                                    p ? { ...p, color: v } : p,
                                  )
                              }
                            }}
                            placeholder="#000000"
                            className="flex-1 px-2 py-1 text-xs font-mono border rounded focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (tempHex) {
                                navigator.clipboard.writeText(tempHex)
                                setCopied(true)
                              }
                            }}
                            className="p-1 text-muted-foreground hover:text-primary cursor-pointer"
                          >
                            {copied ? (
                              <span className="text-xs">Copied!</span>
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setColorPickerOpen(false)}
                            className="text-xs text-muted-foreground hover:text-primary cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                {validationErrors.color && (
                  <p className="text-red-600 text-sm">
                    {validationErrors.color}
                  </p>
                )}
              </div>

              {/* Size */}
              <div className="flex flex-col gap-1">
                <Label>
                  Size <span className="text-red-600">*</span>
                </Label>
                <SingleSelectWithAdd
                  options={[...new Set([...baseSizes, editing.size])].filter(
                    Boolean,
                  )}
                  value={editing.size}
                  onChange={(v) => setEditing({ ...editing, size: v })}
                  triggerClassName="w-full rounded-[4px] min-h-10"
                  placeholder="Select size"
                  addInputPlaceholder="Add custom size..."
                />
                {validationErrors.size && (
                  <p className="text-red-600 text-sm">
                    {validationErrors.size}
                  </p>
                )}
              </div>

              {/* SKU, Stock, Bust Size, Bottom Length */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* SKU */}
                <div className="flex flex-col gap-1">
                  <Label>
                    SKU <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    value={editing.sku}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sku: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="TSH-RED-M"
                  />
                  {validationErrors.sku && (
                    <p className="text-red-600 text-sm">
                      {validationErrors.sku}
                    </p>
                  )}
                </div>

                {/* Stock */}
                <div className="flex flex-col gap-1">
                  <Label>
                    Stock <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    type="number"
                    value={editing.stock}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        stock: e.target.value !== '' ? +e.target.value : '',
                      })
                    }
                    min={0}
                    placeholder="Enter stock"
                  />
                  {validationErrors.stock && (
                    <p className="text-red-600 text-sm">
                      {validationErrors.stock}
                    </p>
                  )}
                </div>

                {/* Weight */}
                <div className="flex flex-col gap-1">
                  <Label>
                    Weight <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    type="number"
                    value={editing.weight}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        weight: e.target.value !== '' ? +e.target.value : '',
                      })
                    }
                    min={0}
                    placeholder="Enter Weight"
                  />
                  {validationErrors.weight && (
                    <p className="text-red-600 text-sm">
                      {validationErrors.weight}
                    </p>
                  )}
                </div>

                {/* Bust Size */}
                <div className="flex flex-col gap-1">
                  <Label>Bust Size (in)</Label>
                  <Input
                    type="number"
                    value={editing.bustSize ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        bustSize:
                          e.target.value === ''
                            ? undefined
                            : Number(e.target.value),
                      })
                    }
                    min={0}
                    step={0.5}
                    placeholder="e.g. 34"
                  />
                  {validationErrors.bustSize && (
                    <p className="text-red-600 text-sm">
                      {validationErrors.bustSize}
                    </p>
                  )}
                </div>

                {/* Bottom Length */}
                <div className="flex flex-col gap-1">
                  <Label>Bottom Length (in)</Label>
                  <Input
                    type="number"
                    value={editing.bottomLength ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        bottomLength:
                          e.target.value === ''
                            ? undefined
                            : Number(e.target.value),
                      })
                    }
                    min={0}
                    step={0.5}
                    placeholder="e.g. 28"
                  />
                  {validationErrors.bottomLength && (
                    <p className="text-red-600 text-sm">
                      {validationErrors.bottomLength}
                    </p>
                  )}
                </div>
              </div>

              {/* Price */}
              <div>
                <Label>Price Details</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-2 mt-2">
                  <div className="flex flex-col gap-1">
                    <Input
                      type="number"
                      value={editing.priceDetails.actualPrice}
                      onChange={(e) => {
                        const actual = Number(e.target.value) || 0
                        const offer =
                          Number(editing.priceDetails.offerPercentage) || 0
                        const discount = actual * (offer / 100)
                        const selling = actual - discount
                        setEditing({
                          ...editing,
                          priceDetails: {
                            ...editing.priceDetails,
                            actualPrice: actual === 0 ? '' : actual,
                            strikeAmount: actual === 0 ? '' : actual,
                            price: Number(selling.toFixed(2)),
                          },
                        })
                      }}
                      placeholder="Actual Price"
                      min={0}
                      step={0.01}
                    />
                    {validationErrors.actualPrice && (
                      <p className="text-red-600 text-xs">
                        {validationErrors.actualPrice}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <Input
                      type="number"
                      value={editing.priceDetails.offerPercentage ?? ''}
                      onChange={(e) => {
                        const offer = e.target.value
                          ? Number(e.target.value)
                          : 0
                        if (offer > 100) return
                        const actual =
                          Number(editing.priceDetails.actualPrice) || 0
                        const discount = actual * (offer / 100)
                        const selling = actual - discount
                        setEditing({
                          ...editing,
                          priceDetails: {
                            ...editing.priceDetails,
                            offerPercentage: offer > 0 ? offer : '',
                            price: Math.round(Number(selling)),
                          },
                        })
                      }}
                      placeholder="Offer %"
                      min={0}
                      max={100}
                      step={0.01}
                    />
                    {validationErrors.offerPercentage && (
                      <p className="text-red-600 text-xs">
                        {validationErrors.offerPercentage}
                      </p>
                    )}
                  </div>
                  <div>
                    <Input
                      type="number"
                      readOnly
                      value={editing.priceDetails.strikeAmount}
                      placeholder="Strike Price"
                      className={`bg-gray-50 ${editing.priceDetails.strikeAmount ? 'line-through text-red-500' : ''}`}
                    />
                  </div>
                  <div>
                    <Input
                      type="number"
                      readOnly
                      value={editing.priceDetails.price}
                      placeholder="Selling Price"
                      className="bg-gray-50 font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Images */}
              <div>
                <Label>
                  Images <span className="text-red-600">*</span>
                </Label>
                <div className="mt-2 space-y-4">
                  {editing.existingImages &&
                    editing.existingImages.length > 0 && (
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <p className="text-sm text-gray-600">
                            {editing._id.startsWith('temp-')
                              ? 'Images to include:'
                              : 'Existing:'}
                          </p>
                          {editing._id.startsWith('temp-') &&
                            editing.existingImages.length > 0 && (
                              <button
                                onClick={() =>
                                  setEditing({ ...editing, existingImages: [] })
                                }
                                className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" /> Clear All
                              </button>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {editing.existingImages.map((img, i) => (
                            <div key={i} className="relative group">
                              <img
                                src={img}
                                alt=""
                                className="h-20 w-20 object-cover rounded border"
                              />
                              <button
                                onClick={() => {
                                  if (editing._id.startsWith('temp-')) {
                                    // For new variants (cloned), just remove from array
                                    removeExistingImage(i)
                                  } else {
                                    // For existing variants, open delete dialog
                                    openDeleteImageDialog(img, editing._id, i)
                                  }
                                }}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  {editing.images.length > 0 && (
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-sm text-gray-600">New:</p>
                        <button
                          onClick={() => setEditing({ ...editing, images: [] })}
                          className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Clear All
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {editing.images.map((img, i) => (
                          <div key={i} className="relative group">
                            <img
                              src={URL.createObjectURL(img)}
                              alt=""
                              className="h-20 w-20 object-cover rounded border"
                            />
                            <button
                              onClick={() => removeNewImage(i)}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageSelect}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full cursor-pointer"
                    >
                      <Upload className="w-4 h-4 mr-2" /> Add Images
                    </Button>
                  </div>
                  {validationErrors.images && (
                    <p className="text-red-600 text-sm">
                      {validationErrors.images}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditModalOpen(false)
                setValidationErrors({})
                navigate({
                  search: (prev) => {
                    const { mode, ...rest } = prev
                    return rest
                  },
                })
              }}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saveMut.isPending}
              className="cursor-pointer"
            >
              {saveMut.isPending ? 'Saving...' : 'Save Variant'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Carousel Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Variant Images</DialogTitle>
          </DialogHeader>
          {carouselImages.length > 0 ? (
            <Carousel className="w-full">
              <CarouselContent>
                {carouselImages.map((src, i) => (
                  <CarouselItem key={i}>
                    <img
                      src={src}
                      alt=""
                      className="w-full h-96 object-contain rounded"
                    />
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
            </Carousel>
          ) : (
            <p className="text-center py-8 text-gray-500">No images</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Variant */}
      <AlertDialog
        open={deleteVariantDialog.open}
        onOpenChange={(open) =>
          !open && setDeleteVariantDialog({ ...deleteVariantDialog, open })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Variant?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            This action cannot be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteVariant}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Image */}
      <AlertDialog
        open={deleteImageDialog.open}
        onOpenChange={(open) =>
          !open && setDeleteImageDialog({ ...deleteImageDialog, open })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Image?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            This action cannot be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteImage}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
