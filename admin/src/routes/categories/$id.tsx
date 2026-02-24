// src/routes/categories.$id.tsx
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { _axios } from '@/lib/axios'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import CategoryFormSkeleton from '@/components/skeletons/CategoryFormSkeleton'
import {
  MultiSelect,
  MultiSelectTrigger,
  MultiSelectValue,
  MultiSelectContent,
  MultiSelectItem,
} from '@/components/ui/multi-select'
import { ImageUploadSection } from '@/components/Imageuploadsection'

interface FormState {
  name: string
  slug: string
  description: string
  order: number | string
  active: boolean
  image: File | null
  attributes: {
    gender: 'WOMEN' | 'MEN' | 'KIDS' | 'LUXE' | 'Find Store' | ''
    ageGroup: 'ADULT' | 'TEEN' | 'CHILD' | 'INFANT' | ''
    season: string[]
  }
}

const initialState: FormState = {
  name: '',
  slug: '',
  description: '',
  order: '',
  active: true,
  image: null,
  attributes: {
    gender: '',
    ageGroup: '',
    season: [],
  },
}

const seasonOptions = ['SPRING', 'SUMMER', 'FALL', 'WINTER', 'ALL-SEASON'] as const

export const Route = createFileRoute('/categories/$id')({
  component: RouteComponent,
})

function RouteComponent() {
  const { id } = Route.useParams()
  const queryClient = useQueryClient()
  const navigate = Route.useNavigate()

  const [form, setForm] = useState<FormState>(initialState)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data: category, isPending } = useQuery({
    queryKey: ['category', id],
    queryFn: async () => {
      const res = await _axios.get(`/admin/categories/${id}`)
      const cat = res.data.data
      setForm({
        name: cat.name || '',
        slug: cat.slug || '',
        description: cat.description || '',
        order: cat.order || '',
        active: cat.active ?? true,
        image: null,
        attributes: {
          gender: cat.attributes?.gender || 'WOMEN',
          ageGroup: cat.attributes?.ageGroup || 'ADULT',
          season: cat.attributes?.season || [],
        },
      })
      return cat
    },
    enabled: id !== 'new',
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        order: Number(form.order),
        status: form.active ? 'active' : 'inactive',
      }

      const url = id === 'new' ? '/admin/categories' : `/admin/categories/${id}`
      const method = id === 'new' ? _axios.post : _axios.put
      return method(url, payload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
    },
    onSuccess: () => {
      toast.success(id === 'new' ? 'Category created!' : 'Category updated!')
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      navigate({ to: '/categories' })
    },
    onError: (err: any) => {
      const message = err.response?.data?.message || err.message || 'Failed to save'
      setErrors({ general: message })
      toast.error(message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const err: Record<string, string> = {}
    if (!form.name.trim()) err.name = 'Name is required'
    if (!form.slug.trim()) err.slug = 'Slug is required'
    setErrors(err)
    if (Object.keys(err).length === 0) mutation.mutate()
  }

  return (
    <>
      {isPending && id !== 'new' ? (
        <CategoryFormSkeleton />
      ) : !isPending && !category && id !== 'new' ? (
        <div className="mx-auto p-8 text-center text-red-600">Category not found.</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8 mx-auto p-4 custom-shadow rounded-[4px]">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">
              {id === 'new' ? 'Create New Category' : 'Edit Category'}
            </h1>
          </div>

          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4">
            {/* Name */}
            <div>
              <label className="text-sm font-medium text-primary">
                Name <span className="text-red-600">*</span>
              </label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Women Apparel"
                className="h-10 rounded-[4px]"
              />
              {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
            </div>

            {/* Slug */}
            <div>
              <label className="text-sm font-medium text-primary">
                Slug <span className="text-red-600">*</span>
              </label>
              <Input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="e.g. women-apparel"
                className="h-10 rounded-[4px]"
              />
              {errors.slug && <p className="text-sm text-destructive mt-1">{errors.slug}</p>}
            </div>

            {/* <div>
              <label className="text-sm font-medium text-primary">Gender</label>
              <Select
                value={form.attributes.gender}
                onValueChange={(v) =>
                  setForm({
                    ...form,
                    attributes: { ...form.attributes, gender: v as any },
                  })
                }
               
              >
                <SelectTrigger   className="h-10 rounded-[4px] w-full">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {['WOMEN', 'MEN', 'KIDS'].map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div> */}

            {/* Age Group */}
            {/* <div>
              <label className="text-sm font-medium text-primary">Age Group</label>
              <Select
                value={form.attributes.ageGroup}
                onValueChange={(v) =>
                  setForm({
                    ...form,
                    attributes: { ...form.attributes, ageGroup: v as any },
                  })
                }
              >
                <SelectTrigger className="h-10 rounded-[4px] w-full">
                  <SelectValue placeholder="Select age group" />
                </SelectTrigger>
                <SelectContent>
                  {['ADULT', 'TEEN', 'CHILD', 'INFANT'].map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div> */}

            {/* Season - MultiSelect */}
            {/* <div className="space-y-2">
              <label className="text-sm font-medium text-primary">Season</label>
              <MultiSelect
                values={form.attributes.season}
                onValuesChange={(values) =>
                  setForm({
                    ...form,
                    attributes: { ...form.attributes, season: values },
                  })
                }
              >
                <MultiSelectTrigger className="max-h-10 rounded-[4px] w-full">
                  <MultiSelectValue
                    placeholder="Select seasons..."
                    clickToRemove
                    overflowBehavior="wrap-when-open"
                    className='cursor-pointer'
                  />
                </MultiSelectTrigger>
                <MultiSelectContent search={{ placeholder: "Search seasons..." }}>
                  {seasonOptions.map((season) => (
                    <MultiSelectItem className='cursor-pointer' key={season} value={season}>
                      {season.replace('-', ' ')}
                    </MultiSelectItem>
                  ))}
                </MultiSelectContent>
              </MultiSelect>
            </div> */}

            {/* Image Upload */}
            <ImageUploadSection
              imageFile={form.image}
              currentImageUrl={category?.image}
              onImageChange={(file: File | null) => setForm({ ...form, image: file })}
            />

            {/* Active Switch */}
            <div className="flex items-center gap-3 h-10 col-span-full">
              <Switch
                checked={form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
              <span className="font-medium text-sm">{form.active ? 'Active' : 'Inactive'}</span>
            </div>

            {/* Description - Full Width */}
            <div className="col-span-full">
              <label className="text-sm font-medium text-primary">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional description..."
                className="min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
              />
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3 pt-6 ">

            <Button className='rounded-[4px] cursor-pointer' type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {id === 'new' ? 'Creating...' : 'Updating...'}
                </>
              ) : (
                <>{id === 'new' ? 'Create Category' : 'Update Category'}</>
              )}
            </Button>
          </div>

          {errors.general && (
            <p className="text-destructive text-center">{errors.general}</p>
          )}
        </form>
      )}
    </>
  )
}