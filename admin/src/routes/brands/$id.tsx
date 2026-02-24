// src/routes/brands.$id.tsx
import { createFileRoute } from '@tanstack/react-router';
import { useState, useRef, type ChangeEvent, type DragEvent, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { _axios } from '@/lib/axios';
import { Image, Plus, Trash2, Upload, X } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import ProductFormSkeleton from '@/components/skeletons/ProductFormSkeleton'; // Reuse or create a BrandFormSkeleton
import BrandFormSkeleton from '@/components/skeletons/BrandFormSkeleton';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface FormState {
  name: string;
  description: string;
  active: boolean;
}

interface FilesState {
  logo: File | null;
}

interface ApiBrand {
  _id: string;
  name: string;
  description: string;
  logo?: string;
  active: boolean;
  isDeleted?: boolean;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const initialState: FormState = {
  name: '',
  description: '',
  active: true,
};

// ─────────────────────────────────────────────────────────────────────────────
// FIELD CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────
interface FieldConfig {
  name: keyof FormState | 'logo';
  label: string;
  placeholder: string;
  type?: 'text' | 'textarea';
  isRequired?: boolean;
  maxLength?: number;
}

const BRAND_FIELDS: FieldConfig[] = [
  {
    name: 'name',
    label: 'Brand Name',
    placeholder: 'Enter brand name',
    isRequired: true,
    maxLength: 100,
  },
  {
    name: 'description',
    label: 'Description',
    placeholder: 'Enter brand description (optional)',
    type: 'textarea',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE & COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export const Route = createFileRoute('/brands/$id')({
  component: RouteComponent,
});

export function RouteComponent() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();

  const [form, setForm] = useState<FormState>(initialState);
  const [files, setFiles] = useState<FilesState>({ logo: null });
  const [existing, setExisting] = useState<{ logo?: string }>({ logo: undefined });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const logoRef = useRef<HTMLInputElement>(null);

  // ─────────────────────────────────────────────────────────────────────────
  // FETCH BRAND
  // ─────────────────────────────────────────────────────────────────────────
  const { data: brand, isPending } = useQuery({
    queryKey: ['brand', id],
    queryFn: async () => {
      const res = await _axios.get(`/admin/brands/${id}`);
      const { name, description, logo, active } = res.data.data;

      setForm({ name, description: description || '', active });
      setExisting({ logo: logo || undefined });
      return res.data.data as ApiBrand;
    },
    enabled: id !== 'new',
    retry: false,
  });

  // ─────────────────────────────────────────────────────────────────────────
  // INPUT HANDLER
  // ─────────────────────────────────────────────────────────────────────────
  const handleInput = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checkbox = e.target as HTMLInputElement;
      setForm((p) => ({ ...p, [name]: checkbox.checked }));
    } else {
      setForm((p) => ({ ...p, [name]: value }));
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // FILE HANDLERS
  // ─────────────────────────────────────────────────────────────────────────
  const checkFileSize = (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      setErrors((e) => ({ ...e, logo: `${file.name} exceeds 5 MB` }));
      return false;
    }
    return true;
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement> | DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const raw = 'dataTransfer' in e ? e.dataTransfer.files : e.target.files;
    if (!raw || raw.length === 0) return;

    const file = raw[0];
    if (!checkFileSize(file)) return;

    setFiles({ logo: file });
    setErrors((e) => {
      const { logo: _, ...rest } = e;
      return rest;
    });
  };

  const clearSelection = () => {
    setFiles({ logo: null });
    setErrors((e) => {
      const { logo: _, ...rest } = e;
      return rest;
    });
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    handleFile(e);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE LOGO DIALOG
  // ─────────────────────────────────────────────────────────────────────────
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; url: string }>({
    open: false,
    url: '',
  });

  const openDeleteDialog = (url: string) => {
    setDeleteDialog({ open: true, url });
  };

  const deleteLogoMutation = useMutation({
    mutationFn: async (url: string) => {
      const key = url.split('amazonaws.com/')[1];
      if (!key) throw new Error('Invalid image URL');
      const encodedKey = encodeURIComponent(key);
      const response = await _axios.delete(`/admin/brands/logo/${id}?key=${encodedKey}`);
      return response.data;
    },
    onSuccess: () => {
      setExisting({ logo: undefined });
      queryClient.invalidateQueries({ queryKey: ['brand', id] });
      setDeleteDialog({ open: false, url: '' });
      toast.success('Logo removed successfully');
    },
    onError: (err: any) => {
      setErrors({ general: err.message || 'Failed to delete logo' });
      setDeleteDialog({ open: false, url: '' });
    },
  });

  const deleteExistingLogo = () => {
    deleteLogoMutation.mutate(deleteDialog.url);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // VALIDATION
  // ─────────────────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const err: Record<string, string> = {};

    if (!form.name.trim()) {
      err.name = 'Brand name is required';
    } else if (form.name.length > 100) {
      err.name = 'Brand name must be ≤100 characters';
    }

    if (form.description && form.description.length > 500) {
      err.description = 'Description must be ≤500 characters';
    }

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SUBMIT
  // ─────────────────────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('description', form.description.trim());
      fd.append('active', String(form.active));

      if (files.logo) fd.append('logo', files.logo);
      // if (existing.logo) fd.append('keepLogo', existing.logo);

      const url = id === 'new' ? '/admin/brands' : `/admin/brands/${id}`;
      const method = id === 'new' ? _axios.post : _axios.put;
      const res = await method(url, fd,{
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.status) {
        const message = id === 'new' ? 'Brand created!' : 'Brand updated!';
        toast.success(message);
        setFiles({ logo: null });
        // setExisting({ logo: data.data.logo || undefined });
        queryClient.invalidateQueries({ queryKey: ['brand', id] });
        // queryClient.invalidateQueries({ queryKey: ['brands'] }); 
        setErrors({});
        navigate({
          to: '/brands',
        })
      } else {
        setErrors({ general: data.message });
      }
    },
    onError: (err: any) => {
      setErrors({ general: err.message });
      toast.error(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) mutation.mutate();
  };

  const previewUrl = (file: File) => URL.createObjectURL(file);
  const isLogoDisabled = !!existing.logo || !!files.logo;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      {isPending && id !== 'new' ? (
        <BrandFormSkeleton />
      ) : !isPending && !brand && id !== 'new' ? (
        <div className="mx-auto p-4 text-center text-red-600">Brand not found.</div>
      ) : (
        <form
          onSubmit={handleSubmit}
          encType="multipart/form-data"
          className="space-y-6 mx-auto p-2 relative mt-2 custom-shadow rounded-[4px] max-w-3xl"
        >
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold">
              {id === 'new' ? 'Create New Brand' : 'Edit Brand'}
            </h1>
          </div>

          {/* BASIC FIELDS */}
          <div className="grid gap-6 md:grid-cols-1">
            {BRAND_FIELDS.map((field) => (
              <div key={field.name} className="flex flex-col gap-1">
                <label className="text-primary">
                  {field.label} {field.isRequired && <span className="text-red-600">*</span>}
                </label>

                {field.type === 'textarea' ? (
                  <textarea
                    name={field.name}
                    value={form[field.name as keyof FormState] as string | number | undefined}
                    onChange={handleInput}
                    placeholder={field.placeholder}
                    className="min-h-24 p-3 border rounded-[4px] focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                    maxLength={field.maxLength}
                  />
                ) : (
                  <Input
                    name={field.name}
                    value={form[field.name as keyof FormState]! as string | number | undefined}
                    onChange={handleInput}
                    placeholder={field.placeholder}
                    className="h-10 rounded-[4px]"
                    maxLength={field.maxLength}
                  />
                )}

                {errors[field.name] && <p className="text-red-600 text-sm">{errors[field.name]}</p>}
              </div>
            ))}
          </div>

          {/* ACTIVE TOGGLE */}
          <div className="flex items-center gap-3">
            <Switch
              className="data-[state=checked]:bg-primary cursor-pointer"
              checked={form.active}
              onCheckedChange={(v) => setForm((p) => ({ ...p, active: v }))}
            />
            <span className="font-medium"> {form.active ? 'Active' : 'Inactive'} </span>
          </div>

          {/* LOGO UPLOAD */}
          <div className="space-y-3">
            <label className="text-primary">
              Brand Logo
              {isLogoDisabled && (
                <span className="text-xs text-muted-foreground ml-1">(already set)</span>
              )}
            </label>

            <div
              className={`
                border-2 border-dashed rounded-lg p-6 text-center transition-all
                ${isLogoDisabled
                  ? 'opacity-50 cursor-not-allowed bg-gray-50'
                  : 'cursor-pointer hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
                }
              `}
              onDragOver={isLogoDisabled ? undefined : handleDragOver}
              onDrop={isLogoDisabled ? undefined : handleDrop}
              onClick={() => !isLogoDisabled && logoRef.current?.click()}
              tabIndex={isLogoDisabled ? -1 : 0}
              onKeyDown={(e) => !isLogoDisabled && e.key === 'Enter' && logoRef.current?.click()}
            >
              <Input
                ref={logoRef}
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isLogoDisabled}
                onChange={handleFile}
              />

              <div className="flex flex-col items-center gap-2">
                {files.logo ? (
                  <>
                    <Image className="w-8 h-8 text-primary" />
                    <p className="text-sm font-medium">{files.logo.name}</p>
                  </>
                ) : isLogoDisabled ? (
                  <>
                    <Image className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Logo already uploaded</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Drag & drop or <span className="text-primary font-medium">click to upload</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Max 5 MB</p>
                  </>
                )}
              </div>
            </div>

            {/* Existing Logo */}
            {existing.logo && (
              <div className="relative inline-block max-w-fit">
                <img
                  src={existing.logo}
                  alt="Brand logo"
                  className="h-32 w-32 object-contain rounded border bg-white p-2"
                />
                <button
                  type="button"
                  onClick={() => openDeleteDialog(existing.logo!)}
                  className="absolute top-1 right-1 flex items-center justify-center 
                             w-7 h-7 bg-red-600 text-white rounded-full 
                             hover:bg-red-700 transition-colors cursor-pointer"
                  aria-label="Remove logo"
                >
                  <Trash2 size={16} />
                </button> 
              </div>
            )}

            {/* New Logo Preview */}
            {files.logo && (
              <div className="relative inline-block max-w-fit">
                <img
                  src={previewUrl(files.logo)}
                  alt="Preview"
                  className="h-32 w-32 object-contain rounded border bg-white p-2"
                />
                <button
                  type="button"
                  onClick={clearSelection}
                  className="absolute top-1 right-1 flex items-center justify-center 
                             w-7 h-7 bg-red-600 text-white rounded-full 
                             hover:bg-red-700 transition-colors cursor-pointer"
                  aria-label="Remove preview"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {errors.logo && <p className="text-red-600 text-sm">{errors.logo}</p>}
          </div>

          {/* SUBMIT */}
          <div className="sticky bottom-4 z-50 flex justify-end">
            <Button type="submit" disabled={mutation.isPending} className="rounded-[4px] cursor-pointer">
              {mutation.isPending
                ? id === 'new'
                  ? 'Creating...'
                  : 'Updating...'
                : id === 'new'
                  ? 'Create Brand'
                  : 'Update Brand'}
            </Button>
          </div>
        </form>
      )}

      {/* DELETE LOGO DIALOG */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ ...deleteDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Logo?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The logo will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteExistingLogo} className="bg-primary hover:bg-primary cursor-pointer">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}