// src/routes/products.$id.tsx
import { createFileRoute } from '@tanstack/react-router';
import { useState, useRef, type ChangeEvent, type DragEvent, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { _axios } from '@/lib/axios';
import { Ban, Image, Plus, Trash2, Upload, X, Copy } from 'lucide-react';
import { SearchableCombobox } from '@/components/ui/SearchableCombobox';
import { Switch } from '@/components/ui/switch';
import { SingleSelectWithAdd } from '@/components/ui/SingleSelectWithAdd';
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
import { HexColorPicker } from 'react-colorful'; // ← NEW
import { toast } from 'sonner';
import ProductFormSkeleton from '@/components/skeletons/ProductFormSkeleton';
import { Textarea } from '@/components/ui/textarea';

// ─────────────────────────────────────────────────────────────────────────────
// Types (unchanged)
// ─────────────────────────────────────────────────────────────────────────────
interface PriceDetails {
  actualPrice: string;
  strikeAmount: string;
  price: string;
  offerPercentage: string;
}

interface PrimaryVariant {
  color: string;
  size: string;
  stock: string;
  sku: string;
  bustSize?: string;
  bottomLength?: string;
  priceDetails: PriceDetails;
  _id?: string;

}

interface FormState {
  brandName: string;
  productName: string;
  description: string;
  category: string;
  productCode: string;
  gst: string;
  ratings: string;
  style: string;
  pattern: string;
  cancelOption: boolean;
  returnAndRefund: boolean;
  primaryVariant: PrimaryVariant;
}

interface FilesState {
  sizeChartImage: File | null;
  primaryVariantImages: File[];
}

interface ApiProduct {
  _id: string;
  brandName: string;
  productName: string;
  description: string;
  category: string;
  productCode: string;
  gst: number;
  ratings?: number;
  cancelOption: boolean;
  returnAndRefund: boolean;
  sizeChartImage?: string;
  primaryVariant: {
    _id: string;
    color: string;
    size: string;
    stock: number;
    sku: string;
    bustSize?: string;
    bottomLength?: string;
    priceDetails: {
      actualPrice: number;
      strikeAmount: number;
      price: number;
      offerPercentage?: number;
    };
    images: string[];
  };
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const baseSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']
const basePatterns = ['Solid', 'Striped', 'Floral', 'Checked', 'Polka Dots', 'Abstract', 'Animal Print', 'Geometric',];

// ─────────────────────────────────────────────────────────────────────────────
// PRESET COLORS (for swatches)
// ─────────────────────────────────────────────────────────────────────────────
const PRESET_COLORS = [
  '#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF',
  '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500', '#800080',
  '#FFC0CB', '#A52A2A', '#808080', '#008000', '#000080',
];

const initialState: FormState = {
  brandName: '',
  productName: '',
  description: '',
  category: '',
  productCode: '',
  gst: '',
  ratings: '',
  style: '',
  pattern: '',
  cancelOption: true,
  returnAndRefund: true,
  primaryVariant: {
    color: '',
    size: '',
    stock: '',
    sku: '',
    bustSize: '',
    bottomLength: '',
    priceDetails: {
      actualPrice: '',
      strikeAmount: '',
      price: '',
      offerPercentage: '',
    },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// FIELD CONFIGURATION (unchanged)
// ─────────────────────────────────────────────────────────────────────────────
type ComboboxEndpoint = '/admin/brands' | '/admin/categories';

interface FieldConfig {
  name:
    | 'brandName'
    | 'category'
    | 'productCode'
    | 'productName'
    | 'pattern'
    | 'style'
    | 'gst'
    | 'ratings'
    | 'description'
    | `primaryVariant.${keyof PrimaryVariant}`
    | `priceDetails.${keyof PriceDetails}`;
  label: string;
  placeholder: string;
  isSelect?: boolean;
  options?: string[];
  type?: 'text' | 'number' | 'combobox' | 'textarea';
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  maxValue?: number;
  maxLength?: number;
  isStriked?: boolean;
  step?: string;
  comboboxProps?: {
    endpoint: ComboboxEndpoint;
    queryKey: string;
  };
}

const BASIC_FIELDS: FieldConfig[] = [
  {
    name: 'brandName',
    label: 'Brand Name',
    placeholder: 'Select or type brand name',
    type: 'combobox',
    comboboxProps: { endpoint: '/admin/brands' as const, queryKey: 'search-brands' },
    isRequired: true,
  },
  {
    name: 'category',
    label: 'Category',
    placeholder: 'Select product category',
    type: 'combobox',
    comboboxProps: { endpoint: '/admin/categories' as const, queryKey: 'search-categories' },
    isRequired: true,
  },
  { name: 'productCode', label: 'Product Code', placeholder: 'Enter unique product code', isRequired: true },
  { name: 'productName', label: 'Product Name', placeholder: 'Enter product display name', isRequired: true },
  { name: 'pattern', label: 'Pattern', placeholder: 'e.g., Solid, Striped, Floral', isSelect: true, options: basePatterns, isRequired: true },
  { name: 'style', label: 'Style', placeholder: 'e.g., Casual, Formal', },
  { name: 'gst', label: 'GST (%)', placeholder: 'Enter GST percentage (0-100)', type: 'number', isRequired: true, maxValue: 100 },
  { name: 'ratings', label: 'Ratings', placeholder: 'Enter average rating (0-5)', type: 'number', isRequired: true, maxValue: 5 },
  { name: 'description', label: 'Description', placeholder: 'Enter detailed product description', isRequired: true, type: 'textarea' },
];

const VARIANT_FIELDS: FieldConfig[] = [
  { name: 'primaryVariant.color', label: 'Color', placeholder: 'e.g., Black, Navy Blue', isRequired: true },
  { name: 'primaryVariant.size', label: 'Size', placeholder: 'e.g., S, M, L, XL', isSelect: true, options: baseSizes, isRequired: true },
  { name: 'primaryVariant.stock', label: 'Stock', placeholder: 'Enter available quantity', type: 'number', isRequired: true },
  { name: 'primaryVariant.sku', label: 'SKU', placeholder: 'Enter unique SKU', isRequired: true },
  { name: 'primaryVariant.bustSize', label: 'Bust Size', placeholder: 'e.g., 34", 36"', type: 'number' },
  { name: 'primaryVariant.bottomLength', label: 'Bottom Length', placeholder: 'e.g., 38", 40"', type: 'number' },
];

const PRICE_FIELDS: FieldConfig[] = [
  { name: 'priceDetails.actualPrice', label: 'Actual Price', placeholder: 'Enter original price', type: 'number', isRequired: true, step: '0.01' },
  { name: 'priceDetails.offerPercentage', label: 'Offer %', placeholder: 'Enter discount percentage (0-100)', type: 'number', step: '0.01' },
  { name: 'priceDetails.strikeAmount', label: 'Strike Amount', placeholder: 'Auto-calculated', type: 'number', isReadOnly: true, isStriked: true, step: '0.01' },
  { name: 'priceDetails.price', label: 'Selling Price', placeholder: 'Auto-calculated', type: 'number', isReadOnly: true, step: '0.01' },
];

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE & COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export const Route = createFileRoute('/products/$id/')({
  component: RouteComponent,
});

export function RouteComponent() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();

  const [form, setForm] = useState<FormState>(initialState);
  const [files, setFiles] = useState<FilesState>({
    sizeChartImage: null,
    primaryVariantImages: [],
  });
  const [existing, setExisting] = useState<{
    sizeChart?: string;
    variantImages: string[];
  }>({ variantImages: [] });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState('');

  const sizeChartRef = useRef<HTMLInputElement>(null);
  const variantImagesRef = useRef<HTMLInputElement>(null);

  // ─────────────────────────────────────────────────────────────────────────
  // COLOR PICKER STATE
  // ─────────────────────────────────────────────────────────────────────────
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [tempHex, setTempHex] = useState(form.primaryVariant.color);
  const [copied, setCopied] = useState(false);

  // Sync tempHex with form
  useEffect(() => {
    setTempHex(form.primaryVariant.color);
  }, [form.primaryVariant.color]);

  // Auto-hide copy feedback
  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE DIALOG STATE
  // ─────────────────────────────────────────────────────────────────────────
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    url: string;
    type: 'sizeChart' | 'variant';
  }>({ open: false, url: '', type: 'variant' });

  // ─────────────────────────────────────────────────────────────────────────
  // FETCH PRODUCT (unchanged)
  // ─────────────────────────────────────────────────────────────────────────
  const { data: product, isPending } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await _axios.get(`/admin/products/${id}`);
      const {
        brandName,
        productName,
        description,
        category,
        productCode,
        gst,
        ratings,
        cancelOption,
        returnAndRefund,
        primaryVariant,
        sizeChartImage,
        pattern,
        style
      } = res.data.data.product;

      setForm({
        brandName,
        productName,
        description,
        category,
        productCode,
        gst: String(gst),
        ratings: String(ratings ?? ''),
        pattern: pattern ?? '',
        style: style ?? '',
        cancelOption,
        returnAndRefund,
        primaryVariant: {
          color: primaryVariant.color,
          size: primaryVariant.size,
          stock: String(primaryVariant.stock),
          sku: primaryVariant.sku,
          bustSize: primaryVariant.bustSize ?? '',
          bottomLength: primaryVariant.bottomLength ?? '',
          priceDetails: {
            actualPrice: String(primaryVariant.priceDetails.actualPrice),
            strikeAmount: String(primaryVariant.priceDetails.strikeAmount),
            price: String(primaryVariant.priceDetails.price),
            offerPercentage: primaryVariant.priceDetails.offerPercentage !== 0 ? String(primaryVariant.priceDetails.offerPercentage) : '',
          },
        },
      });

      setExisting({
        sizeChart: sizeChartImage,
        variantImages: primaryVariant.images ?? [],
      });
      return res.data.data.product as ApiProduct;
    },
    enabled: id !== 'new' && id !== undefined,
    retry: false,
  });

  // ─────────────────────────────────────────────────────────────────────────
  // INPUT HANDLER (Preserves decimals)
  // ─────────────────────────────────────────────────────────────────────────
  const handleInput = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;

    if (name.startsWith('primaryVariant.')) {
      const key = name.replace('primaryVariant.', '') as keyof PrimaryVariant;
      setForm((p) => ({
        ...p,
        primaryVariant: { ...p.primaryVariant, [key]: value },
      }));
    } else if (name.startsWith('priceDetails.')) {
      const key = name.replace('priceDetails.', '') as keyof PriceDetails;
      const numericValue = (value === '' || value === '0') ? '' : value;
            console.log(name)
      if(name === 'priceDetails.offerPercentage' && Number(value) > 100){
        setErrors(e => ({...e, offerPercentage: "Offer Percentage must be less than or equal to 100"}))
        return
      }
      setForm((p) => ({
        ...p,
        primaryVariant: {
          ...p.primaryVariant,
          priceDetails: { ...p.primaryVariant.priceDetails, [key]: numericValue },
        },
      }));

      if (key === 'actualPrice' || key === 'offerPercentage') {
        if (name === 'priceDetails.offerPercentage') {
          handleCalculation(Number(form.primaryVariant.priceDetails.actualPrice), Number(value));
        }
        if (name === 'priceDetails.actualPrice') {
          handleCalculation(Number(value), Number(form.primaryVariant.priceDetails.offerPercentage));
        }
      }
    } else if (type === 'checkbox') {
      setForm((p) => ({ ...p, [name]: checked }));
    } else {
      setForm((p) => ({ ...p, [name]: value }));
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // CALCULATION (With 2 decimal precision)
  // ─────────────────────────────────────────────────────────────────────────
  const handleCalculation = (actualPrice: number, offerPercentage: number) => {
    if (actualPrice <= 0 || offerPercentage < 0 || offerPercentage > 100) {
      console.log(offerPercentage)
      if(offerPercentage > 100){
        setErrors(e => ({...e, offerPercentage: "Offer Percentage must be less than or equal to 100"}))
        return
      }
      setForm((p: any) => ({
        ...p,
        primaryVariant: {
          ...p.primaryVariant,
          priceDetails: {
            ...p.primaryVariant.priceDetails,
            strikeAmount: '',
            price: '',
            offerPercentage: '',
          },
        },
      }));
      return;
    }

    const discount = actualPrice * (offerPercentage / 100);
    const sellingPrice = actualPrice - discount;
console.log("thiss",offerPercentage.toFixed(2))
    setForm((p: any) => ({
      ...p,
      primaryVariant: {
        ...p.primaryVariant,
        priceDetails: {
          ...p.primaryVariant.priceDetails,
          actualPrice: actualPrice.toFixed(2),
          offerPercentage: offerPercentage === 0 ? '' : offerPercentage.toFixed(2),
          strikeAmount: actualPrice.toFixed(2),
          price: Math.round(sellingPrice),
        },
      },
    }));
  };

  // ─────────────────────────────────────────────────────────────────────────
  // FILE HANDLERS (unchanged)
  // ─────────────────────────────────────────────────────────────────────────
  const checkFileSize = (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      setErrors((e) => ({
        ...e,
        [file === files.sizeChartImage ? 'sizeChartImage' : 'primaryVariantImages']: `${file.name} exceeds 5 MB`,
      }));
      return false;
    }
    return true;
  };

  const handleFile = (
    e: ChangeEvent<HTMLInputElement> | DragEvent<HTMLDivElement>,
    key: keyof FilesState
  ) => {
    e.preventDefault();
    const raw = 'dataTransfer' in e ? e.dataTransfer.files : e.target.files;
    if (!raw) return;

    const list = Array.from(raw);
    const valid = list.filter(checkFileSize);
    if (valid.length !== list.length) return;

    if (key === 'primaryVariantImages') {
      setFiles((p) => ({ ...p, [key]: valid }));
    } else {
      setFiles((p) => ({ ...p, [key]: valid[0] ?? null }));
    }

    setErrors((e) => {
      const { [key]: _, ...rest } = e;
      return rest;
    });
  };

  const clearSelection = (key: keyof FilesState) => {
    setFiles((p) => ({ ...p, [key]: key === 'primaryVariantImages' ? [] : null }));
    setErrors((e) => {
      const { [key]: _, ...rest } = e;
      return rest;
    });
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (key: keyof FilesState) => (e: DragEvent<HTMLDivElement>) => {
    handleFile(e, key);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE IMAGE (via Dialog)
  // ─────────────────────────────────────────────────────────────────────────
  const openDeleteDialog = (url: string, type: 'sizeChart' | 'variant') => {
    setDeleteDialog({ open: true, url, type });
  };

  const deleteImageMutation = useMutation({
    mutationFn: async ({ url, type }: { url: string; type: 'sizeChart' | 'variant' }) => {
      const key = url.split('amazonaws.com/')[1];
      if (!key) throw new Error('Invalid image URL');
      const encodedKey = encodeURIComponent(key);
      const api = type === 'sizeChart' ? `products/size-chart-image?key=${encodedKey}&productId=${id}` : `products/variant-image/${id}/${product?.primaryVariant?._id}?key=${encodedKey}`;
      const response = await _axios.delete(`/admin/${api}`, {
        data: { url: key },
      });
      return { type, response: response.data };
    },
    onSuccess: (data) => {
      const { type } = data;

      if (type === 'sizeChart') {
        setExisting((p) => ({ ...p, sizeChart: undefined }));
      } else {
        setExisting((p) => ({
          ...p,
          variantImages: p.variantImages.filter((u) => u !== deleteDialog.url),
        }));
      }

      queryClient.invalidateQueries({ queryKey: ['product', id] });
      setDeleteDialog({ open: false, url: '', type: 'variant' });
    },
    onError: (err: any) => {
      setErrors((e) => ({ ...e, general: err.message || 'Failed to delete image' }));
      setDeleteDialog((d) => ({ ...d, open: false }));
    },
  });

  const deleteExistingImage = () => {
    deleteImageMutation.mutate({
      url: deleteDialog.url,
      type: deleteDialog.type,
    });
  };

  const toTitleCase = (str: string): string => {
    return str
      .replace(/([A-Z])/g, ' $1')
      .trim()
      .replace(/\b\w+/g, (word) => {
        const acronyms = ['gst', 'sku', 'id', 'url', 'api'];
        const lower = word.toLowerCase();
        return acronyms.includes(lower)
          ? lower.toUpperCase()
          : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      });
  };

  // ─────────────────────────────────────────────────────────────────────────
  // VALIDATION (Supports decimals)
  // ─────────────────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const err: Record<string, string> = {};

    (['brandName', 'productName', 'description', 'category', 'productCode', 'pattern', 'ratings'] as const).forEach((k) => {
      if (!form[k]) {
        err[k] = `${toTitleCase(k)} is required`;
      }
    });

    if (!form.gst || isNaN(+form.gst) || +form.gst < 0 || +form.gst > 100)
      err.gst = 'GST must be 0-100';

    if (form.ratings && (isNaN(+form.ratings) || +form.ratings < 0 || +form.ratings > 5))
      err.ratings = 'Ratings must be 0-5';

    (['color', 'size', 'stock'] as const).forEach((k) => {
      if (!form.primaryVariant[k])
        err[`primaryVariant.${k}`] = `Variant ${k} is required`;
    });
    (['sku'] as const).forEach((k) => {
      if (!form.primaryVariant[k])
        err[`primaryVariant.${k}`] = `Variant ${toTitleCase(k)} is required`;
    });

    const pd = form.primaryVariant.priceDetails;
    (['actualPrice'] as const).forEach((k) => {
      const val = pd[k];
      if (val === '' || isNaN(parseFloat(val)) || parseFloat(val) < 0)
        err[`priceDetails.${k}`] = `${toTitleCase(k)} must be ≥0`;
    });
    if (pd.offerPercentage && parseFloat(pd.offerPercentage) > 100)
      err['priceDetails.offerPercentage'] = 'Offer % must be ≤100';

    if (isNaN(+form.primaryVariant.stock) || +form.primaryVariant.stock < 0)
      err['primaryVariant.stock'] = 'Stock must be ≥0';

    const totalVariantImages = files.primaryVariantImages.length + existing.variantImages.length;
    if (totalVariantImages === 0)
      err.primaryVariantImages = 'At least one variant image is required';

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SUBMIT
  // ─────────────────────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('productDetails', JSON.stringify(form));
      fd.append('primaryVariant', JSON.stringify(form.primaryVariant));

      if (files.sizeChartImage) fd.append('sizeChartImage', files.sizeChartImage);
      files.primaryVariantImages.forEach((f) => fd.append('primaryVariantImages', f));
      fd.append('keepVariantImages', JSON.stringify(existing.variantImages));

      const url = id === 'new' ? '/admin/products' : `/admin/products/${id}`;
      const method = id === 'new' ? _axios.post : _axios.put;
      const res = await method(url, fd);
      return res.data;
    },
    onSuccess: (data) => {
      if (data.status) {
        setSuccess('Product saved successfully!');
        const message = id === 'new' ? 'Product created successfully!' : 'Product updated successfully!';
        toast.success(message);
        setFiles({ sizeChartImage: null, primaryVariantImages: [] });
        setExisting({
          sizeChart: data.data.sizeChartImage,
          variantImages: data.data.primaryVariant?.images ?? [],
        });
        queryClient.invalidateQueries({ queryKey: ['product', id] });
        setErrors({});
        navigate({ to: `/products` });
      } else {
        setErrors({ general: data.message });
      }
    },
    onError: (err: any) => {
      setErrors({ general: err.message });
      toast.error(err.message);
    },
  });

  const handleAddVariant = () => {
    navigate({ to: `/products/$id/variants`, params: { id }, search: { mode: 'add' } });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    if (validate()) mutation.mutate();
  };

  const previewUrl = (file: File) => URL.createObjectURL(file);
  const isSizeChartDisabled = !!existing.sizeChart || !!files.sizeChartImage;

  // ─────────────────────────────────────────────────────────────────────────
  // HELPER: Get nested field value
  // ─────────────────────────────────────────────────────────────────────────
  const getFieldValue = (name: string, type?: string): any => {
    const parts = name.split('.');
    let value: any;

    if (parts.length === 1) {
      value = (form as any)[parts[0]] ?? '';
    } else if (parts[0] === 'primaryVariant') {
      value = form.primaryVariant[parts[1] as keyof PrimaryVariant] ?? '';
    } else if (parts[0] === 'priceDetails') {
      value = form.primaryVariant.priceDetails[parts[1] as keyof PriceDetails] ?? '';
    } else {
      value = '';
    }

    if (typeof value === 'string' && value !== '' && type === 'number' && !isNaN(parseFloat(value))) {
      return parseFloat(value);
    }
    return value;
  };

  const currentSize = form.primaryVariant.size;
  const allSizes = [...baseSizes, currentSize].filter((s): s is string => !!s && s.trim() !== '');
  const uniqueSizes = Array.from(new Set(allSizes));

  const currentPattern = form.pattern;
  const allPatterns = [...basePatterns, currentPattern].filter((p): p is string => !!p && p.trim() !== '');
  const uniquePatterns = Array.from(new Set(allPatterns));

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
        <>
    {
      isPending && id !== 'new' ? <ProductFormSkeleton /> : !isPending && !product && id !== 'new' ? (
        <div className="mx-auto p-4 text-center text-red-600">Product not found.</div>
      ) : 
      <> 
            <form
        onSubmit={handleSubmit}
        encType="multipart/form-data"
        className="space-y-6 mx-auto p-2 relative mt-2 custom-shadow rounded-[4px]"
      >
        {/* BASIC FIELDS */}
        <div>
          <div className="flex justify-between">
            <h1 className="text-xl font-medium mb-4">Product Details</h1>
            {product && (
              <Button type="button" className='cursor-pointer rounded-[4px]' onClick={handleAddVariant}>
                <Plus className="mr-2 h-4 w-4" /> Add Variant
              </Button>
            )}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {BASIC_FIELDS.map((field) => (
              <div key={field.name} className="flex flex-col gap-1">
                <label className="text-primary">
                  {field.label} {field.isRequired && <span className="text-red-600">*</span>}
                </label>

                {field.type === 'combobox' && field.comboboxProps ? (
                  <SearchableCombobox
                    value={form[field.name as 'brandName' | 'category']}
                    onChange={(v) => setForm((p) => ({ ...p, [field.name]: v }))}
                    placeholder={field.placeholder}
                    endpoint={field.comboboxProps.endpoint}
                    queryKey={field.comboboxProps.queryKey}
                    triggerClassName="w-full rounded-[4px] h-10"
                  />
                ) : field.isSelect ? (
                  <SingleSelectWithAdd
                    options={uniquePatterns}
                    value={currentPattern || undefined}
                    onChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        pattern: v,
                      }))
                    }
                    triggerClassName="w-full rounded-[4px] min-h-10"
                    placeholder="Select pattern"
                    addInputPlaceholder="Add custom pattern..."
                  />
                ) : field.type === 'textarea' ? (
                  <Textarea
                    name={field.name as string}
                    value={getFieldValue(field.name as string, field.type ?? "text")}
                    onChange={handleInput}
                    placeholder={field.placeholder}
                    className="h-10 rounded-[4px]"
                    
                  />
                ) : (
                  <Input
                    name={field.name as string}
                    value={getFieldValue(field.name as string, field.type ?? "text")}
                    onChange={handleInput}
                    placeholder={field.placeholder}
                    className="h-10 rounded-[4px]"
                    type={field.type === 'number' ? 'number' : 'text'}
                    min={field.type === 'number' ? 0 : undefined}
                    max={field.type === 'number' && field.maxValue ? field.maxValue : undefined}
                    step={field.type === 'number' ? '0.01' : undefined}
                  />
                )}

                {errors[field.name] && <p className="text-red-600 text-sm">{errors[field.name]}</p>}
              </div>
            ))}
          </div>
        </div>

        {/* TOGGLES */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center">
            <Switch
              className="data-[state=checked]:bg-primary cursor-pointer mr-2"
              checked={form.cancelOption}
              onCheckedChange={(v) => setForm((p) => ({ ...p, cancelOption: v }))}
            />
            <span>Cancel Option Available</span>
          </div>
          <div className="flex items-center">
            <Switch
              className="data-[state=checked]:bg-primary cursor-pointer mr-2"
              checked={form.returnAndRefund}
              onCheckedChange={(v) => setForm((p) => ({ ...p, returnAndRefund: v }))}
            />
            <span>Return & Refund Available</span>
          </div>
        </div>

        {/* PRIMARY VARIANT */}
        <section>
          <div className="flex justify-between mb-2">
            <h2 className="text-xl font-medium">Primary Variant</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {VARIANT_FIELDS.map((field) => (
              <div key={field.name} className="flex flex-col gap-1">
                <label className="text-primary">
                  {field.label} {field.isRequired && <span className="text-red-600">*</span>}
                </label>

                {/* COLOR PICKER FIELD */}
                {field.name === 'primaryVariant.color' ? (
                  <div className="relative">
                    {/* Trigger Button */}
                    <button
                      type="button"
                      onClick={() => setColorPickerOpen(!colorPickerOpen)}
                      className="w-full h-10 px-3 rounded-[4px] border flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded border shadow-sm"
                          style={{ backgroundColor: form.primaryVariant.color || '#cccccc' }}
                        />
                        <span className="text-sm font-medium">
                          {form.primaryVariant.color || 'Select color'}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">
                        {form.primaryVariant.color || '#cccccc'}
                      </span>
                    </button>

                    {/* Color Picker Popup */}
                    {colorPickerOpen && (
                      <div className="absolute top-full left-0 mt-2 z-50 bg-white p-4 rounded-lg shadow-xl border w-72">
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setColorPickerOpen(false)}
                        />
                        <div className="relative z-50 space-y-4">
                          {/* Picker */}
                          <HexColorPicker
                            color={tempHex || '#000000'}
                            onChange={(hex) => {
                              setTempHex(hex);
                              setForm(p => ({
                                ...p,
                                primaryVariant: { ...p.primaryVariant, color: hex }
                              }));
                            }}
                          />

                          {/* Preset Swatches */}
                          <div className="grid grid-cols-8 gap-1">
                            {PRESET_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => {
                                  setTempHex(c);
                                  setForm(p => ({
                                    ...p,
                                    primaryVariant: { ...p.primaryVariant, color: c }
                                  }));
                                }}
                                className="w-6 h-6 rounded border-2 border-gray-300 hover:border-primary transition-colors"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>

                          {/* HEX Input */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-muted-foreground">HEX:</span>
                            <input
                              type="text"
                              value={tempHex}
                              onChange={(e) => {
                                let val = e.target.value.toUpperCase();
                                if (!val.startsWith('#') && val) val = `#${val}`;
                                if (/^#?[0-9A-Fa-f]{0,6}$/.test(val.replace('#', '')) || val === '#') {
                                  setTempHex(val);
                                  if (val.length === 7) {
                                    setForm(p => ({
                                      ...p,
                                      primaryVariant: { ...p.primaryVariant, color: val }
                                    }));
                                  }
                                }
                              }}
                              onBlur={() => {
                                if (tempHex.length === 7 || tempHex === '') {
                                  setForm(p => ({
                                    ...p,
                                    primaryVariant: { ...p.primaryVariant, color: tempHex }
                                  }));
                                }
                              }}
                              placeholder="#000000"
                              className="flex-1 px-2 py-1 text-xs font-mono border rounded focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (tempHex) {
                                  navigator.clipboard.writeText(tempHex);
                                  setCopied(true);
                                }
                              }}
                              className="p-1 text-muted-foreground hover:text-primary transition-colors"
                              title="Copy HEX"
                            >
                              {copied ? <span className="text-xs">Copied!</span> : <Copy size={14} />}
                            </button>
                          </div>

                          {/* Footer */}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setColorPickerOpen(false)}
                              className="text-xs text-muted-foreground hover:text-primary"
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    {errors['primaryVariant.color'] && (
                      <p className="text-red-600 text-sm mt-1">{errors['primaryVariant.color']}</p>
                    )}
                  </div>
                ) : field.isSelect ? (
                  <SingleSelectWithAdd
                    options={uniqueSizes}
                    value={currentSize || undefined}
                    onChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        primaryVariant: { ...p.primaryVariant, size: v },
                      }))
                    }
                    triggerClassName="w-full rounded-[4px] min-h-10"
                    placeholder="Select size"
                    addInputPlaceholder="Add custom size..."
                  />
                ) : (
                  <Input
                    name={field.name as string}
                    value={getFieldValue(field.name as string, field.type ?? "text")}
                    onChange={handleInput}
                    placeholder={field.placeholder}
                    className="h-10 rounded-[4px]"
                    type={field.type === 'number' ? 'number' : 'text'}
                    min={field.type === 'number' ? 0 : undefined}
                    max={field.type === 'number' && field.maxValue ? field.maxValue : undefined}
                    step={field.type === 'number' ? '0.01' : undefined}
                  />
                )}
                {errors[field.name] && field.name !== 'primaryVariant.color' && (
                  <p className="text-red-600 text-sm">{errors[field.name]}</p>
                )}
              </div>
            ))}

            {/* PRICE FIELDS (unchanged) */}
            {PRICE_FIELDS.map((field) => (
              <div key={field.name} className="flex flex-col gap-1">
                <label className="text-primary">
                  {field.label} {field.isRequired && <span className="text-red-600">*</span>}
                </label>
                <Input
                  name={field.name as string}
                  value={getFieldValue(field.name as string, field.type ?? "text")}
                  onChange={handleInput}
                  placeholder={field.placeholder}
                  className={`h-10 rounded-[4px] placeholder:line-clamp-none ${
                    field.isStriked && getFieldValue(field.name as string) ? 'line-through text-red-500' : ''
                  }`}
                  type="number"
                  inputMode="decimal"
                  step={field.step || '0.01'}
                  min={0}
                  max={field.maxValue}
                  readOnly={field.isReadOnly}
                  disabled={field.isReadOnly}
                />
                {errors[field.name] && <p className="text-red-600 text-sm">{errors[field.name]}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* FILE UPLOADS (unchanged) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Size Chart */}
          <div className="flex flex-col gap-2">
            <label className="text-primary">
              Size Chart Image
              {isSizeChartDisabled && (
                <span className="text-xs text-muted-foreground ml-1">(already set)</span>
              )}
            </label>

            <div
              className={`
                border-2 border-dashed rounded-lg p-6 text-center transition-all
                ${isSizeChartDisabled
                  ? 'opacity-50 cursor-not-allowed bg-gray-50'
                  : 'cursor-pointer hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
                }
              `}
              onDragOver={isSizeChartDisabled ? undefined : handleDragOver}
              onDrop={isSizeChartDisabled ? undefined : handleDrop('sizeChartImage')}
              onClick={() => !isSizeChartDisabled && sizeChartRef.current?.click()}
              tabIndex={isSizeChartDisabled ? -1 : 0}
              onKeyDown={(e) => !isSizeChartDisabled && e.key === 'Enter' && sizeChartRef.current?.click()}
            >
              <Input
                ref={sizeChartRef}
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isSizeChartDisabled}
                onChange={(e) => handleFile(e, 'sizeChartImage')}
              />

              <div className="flex flex-col items-center gap-2">
                {files.sizeChartImage ? (
                  <>
                    <Image className="w-8 h-8 text-primary" />
                    <p className="text-sm font-medium">{files.sizeChartImage.name}</p>
                  </>
                ) : isSizeChartDisabled ? (
                  <>
                    <Ban className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Size chart already set</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Drag & drop or <span className="text-primary font-medium">click to upload</span>
                    </p>
                  </>
                )}
              </div>
            </div>

            {existing.sizeChart && (
              <div className="relative inline-block max-w-fit">
                <img
                  src={existing.sizeChart}
                  alt="Size chart"
                  className="max-h-40 rounded border"
                />
                <button
                  type="button"
                  onClick={() => openDeleteDialog(existing.sizeChart!, 'sizeChart')}
                  className="absolute top-1 right-1 flex items-center justify-center 
                             w-7 h-7 bg-red-600 text-white rounded-full 
                             hover:bg-red-700 transition-colors cursor-pointer"
                  aria-label="Remove size chart"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}

            {files.sizeChartImage && (
              <div className="relative inline-block max-w-fit">
                <img
                  src={previewUrl(files.sizeChartImage)}
                  alt="Preview"
                  className="max-h-40 rounded border"
                />
                <button
                  type="button"
                  onClick={() => clearSelection('sizeChartImage')}
                  className="absolute top-1 right-1 flex items-center justify-center 
                             w-7 h-7 bg-red-600 text-white rounded-full 
                             hover:bg-red-700 transition-colors cursor-pointer"
                  aria-label="Remove preview"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {errors.sizeChartImage && <p className="text-red-600 text-sm">{errors.sizeChartImage}</p>}
          </div>

          {/* Variant Images */}
          <div className="flex flex-col gap-2">
            <label className="text-primary">
              Primary Variant Images <span className="text-xs">(min 1)</span>{' '}
              <span className="text-red-600">*</span>
            </label>

            <div
              className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors hover:border-primary"
              onDragOver={handleDragOver}
              onDrop={handleDrop('primaryVariantImages')}
              onClick={() => variantImagesRef.current?.click()}
            >
              <Input
                ref={variantImagesRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFile(e, 'primaryVariantImages')}
              />

              <div className="flex flex-col items-center gap-2">
                {files.primaryVariantImages.length > 0 ? (
                  <>
                    <Image className="w-8 h-8 text-primary" />
                    <p className="text-sm font-medium">
                      {files.primaryVariantImages.length} image(s) selected
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Drag & drop images here or{' '}
                      <span className="text-primary font-medium">click to upload</span>
                    </p>
                  </>
                )}
              </div>
            </div>

            {files.primaryVariantImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {files.primaryVariantImages.map((f, i) => (
                  <div key={i} className="relative">
                    <img
                      src={previewUrl(f)}
                      alt={`Preview ${i}`}
                      className="h-28 w-28 object-cover rounded border"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((p) => ({
                          ...p,
                          primaryVariantImages: p.primaryVariantImages.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {existing.variantImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {existing.variantImages.map((url) => (
                  <div key={url} className="relative">
                    <img src={url} alt="Variant" className="h-28 w-28 object-cover rounded border" />
                    <button
                      type="button"
                      onClick={() => openDeleteDialog(url, 'variant')}
                      className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {errors.primaryVariantImages && (
              <p className="text-red-600 text-sm">{errors.primaryVariantImages}</p>
            )}
          </div>
        </div>

        {/* MESSAGES & SUBMIT */}
        {/* {errors.general && <p className="text-red-600">{errors.general}</p>}
        {success && <p className="text-green-600">{success}</p>} */}

        <div className="sticky bottom-4 z-50 flex justify-end">
          <Button type="submit" disabled={mutation.isPending} className="rounded-[4px] cursor-pointer">
            {mutation.isPending
              ? id === 'new'
                ? 'Saving...'
                : 'Updating...'
              : id === 'new'
              ? 'Create Product'
              : 'Update Product'}
          </Button>
        </div>
      </form>

      <AlertDialog open={deleteDialog.open} onOpenChange={(open: boolean) => !open && setDeleteDialog((d) => ({ ...d, open }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Image?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This image will be permanently removed from the product.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className='cursor-pointer'>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteExistingImage} className="bg-primary hover:bg-primary cursor-pointer">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </>
    }

    </>
  );
}