// src/routes/coupons/$id.tsx
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { _axios } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { ArrowLeft, Copy, RefreshCw } from 'lucide-react';
import CouponFormSkeleton from '@/components/skeletons/CouponFormSkeleton';

interface FormState {
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed_amount' | 'free_shipping' | 'bogo' | '';
  discountValue: string;
  maxDiscountAmount: string;
  minOrderValue: string;
  usageLimitTotal: string;
  usageLimitPerUser: string;
  userEligibility: 'new' | 'registered' | 'all';
  startDate: string;
  endDate: string;
  loyaltyPoints: string;
  combinable: boolean;
  isActive: boolean;
}

const initialState: FormState = {
  code: '',
  title: '',
  description: '',
  discountType: '',
  discountValue: '',
  maxDiscountAmount: '',
  minOrderValue: '',
  usageLimitTotal: '',
  usageLimitPerUser: '',
  userEligibility: 'all',
  startDate: new Date().toISOString().split('T')[0],
  endDate: '',
  loyaltyPoints: '',
  combinable: false,
  isActive: true,
};

export const Route = createFileRoute('/coupons/$id')({
  component: CouponFormPage,
});

function CouponFormPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id !== 'new' && id !== undefined;

  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const codeRef = useRef<HTMLInputElement>(null);

  // FETCH COUPON
  const { data: coupon, isPending } = useQuery({
    queryKey: ['coupon', id],
    queryFn: async () => {
      const res = await _axios.get(`/admin/coupon/${id}`);
      return res.data.data;
    },
    enabled: isEdit,
  });

useEffect(() => {
  if (!coupon) return;

  const dt = coupon.discountType;
  const validDiscountTypes = ['percentage', 'fixed_amount', 'free_shipping', 'bogo'];
  console.log(dt,'dt')
  const discountType = validDiscountTypes.includes(dt) ? dt : 'ee';
  console.log(discountType,'discountType')
  const ue = coupon.userEligibility;
  const validEligibility = ['new', 'registered', 'all'];
  const userEligibility = validEligibility.includes(ue) ? ue : 'all';

  setForm({
    code: coupon.code || '',
    title: coupon.title || '',
    description: coupon.description || '',
    discountType,
    discountValue: coupon.discountValue != null ? String(coupon.discountValue) : '',
    maxDiscountAmount: coupon.maxDiscountAmount != null ? String(coupon.maxDiscountAmount) : '',
    minOrderValue: coupon.minOrderValue != null ? String(coupon.minOrderValue) : '',
    usageLimitTotal: coupon.usageLimitTotal != null ? String(coupon.usageLimitTotal) : '',
    usageLimitPerUser: coupon.usageLimitPerUser != null ? String(coupon.usageLimitPerUser) : '',
    userEligibility,
    startDate: coupon.startDate ? new Date(coupon.startDate).toISOString().split('T')[0] : '',
    endDate: coupon.endDate ? new Date(coupon.endDate).toISOString().split('T')[0] : '',
    loyaltyPoints: coupon.loyaltyPoints != null ? String(coupon.loyaltyPoints) : '',
    combinable: !!coupon.combinable,
    isActive: !!coupon.isActive,
  });
}, [coupon]);;
console.log(form)
  // AUTO COPY FEEDBACK
  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 1500);
      return () => clearTimeout(t);
    }
  }, [copied]);

  // INPUT HANDLER
  const handleInput = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    setErrors(e => ({ ...e, [name]: '' }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setForm(p => ({ ...p, [name]: value }));
    setErrors(e => ({ ...e, [name]: '' }));
  };

  const handleSwitch = (name: string, checked: boolean) => {
    setForm(p => ({ ...p, [name]: checked }));
  };

  // MANUAL VALIDATION
  const validate = (): boolean => {
    const err: Record<string, string> = {};

    if (!form.title.trim()) err.title = 'Title is required';
    if (!form.code.trim()) err.code = 'Coupon code is required';
    else if (form.code.length < 3 || form.code.length > 20) err.code = 'Code must be 3-20 characters';

    if (!form.discountValue || isNaN(+form.discountValue) || +form.discountValue <= 0)
      err.discountValue = 'Discount value must be greater than 0';

    if (form.discountType === 'percentage' && +form.discountValue > 100)
      err.discountValue = 'Percentage cannot exceed 100';

    if (!form.startDate) err.startDate = 'Start date is required';

    if (form.endDate && new Date(form.endDate) < new Date(form.startDate))
      err.endDate = 'End date cannot be before start date';

    if (form.minOrderValue && (isNaN(+form.minOrderValue) || +form.minOrderValue < 0))
      err.minOrderValue = 'Min order must be ≥0';

    if (form.maxDiscountAmount && (isNaN(+form.maxDiscountAmount) || +form.maxDiscountAmount < 0))
      err.maxDiscountAmount = 'Max discount must be ≥0';

    if (form.usageLimitTotal && (isNaN(+form.usageLimitTotal) || +form.usageLimitTotal < 1))
      err.usageLimitTotal = 'Usage limit must be ≥1';

    if (form.usageLimitPerUser && (isNaN(+form.usageLimitPerUser) || +form.usageLimitPerUser < 1))
      err.usageLimitPerUser = 'Per user limit must be ≥1';

    if (form.loyaltyPoints && (isNaN(+form.loyaltyPoints) || +form.loyaltyPoints < 0))
      err.loyaltyPoints = 'Loyalty points must be ≥0';

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  // AUTO GENERATE CODE FROM BACKEND
  const generateCode = async () => {
    setIsGenerating(true);
    try {
      const res = await _axios.get('/admin/coupon/generate-code', {
        params: { prefix: 'OFFER' }
      });
      if (res.data.status && res.data.code) {
        setForm(p => ({ ...p, code: res.data.code }));
        // toast.success('Code generated successfully');
        codeRef.current?.focus();
      }
      return res.data;
    } catch (error: any) {
      toast.error('Failed to generate code');
    } finally {
      setIsGenerating(false);
    }
  };

  useQuery({
    queryKey: ['coupons'],
    queryFn: generateCode,
    enabled: id === 'new',
    retry: false,
  })

  // SUBMIT
  const mutation = useMutation({
    mutationFn: async () => {
      const payload: any = {
        code: form.code.toUpperCase(),
        title: form.title,
        description: form.description || undefined,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : undefined,
        minOrderValue: form.minOrderValue ? Number(form.minOrderValue) : undefined,
        usageLimitTotal: form.usageLimitTotal ? Number(form.usageLimitTotal) : undefined,
        usageLimitPerUser: form.usageLimitPerUser ? Number(form.usageLimitPerUser) : undefined,
        userEligibility: form.userEligibility || undefined,
        startDate: new Date(form.startDate).toISOString(),
        endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
        loyaltyPoints: form.loyaltyPoints ? Number(form.loyaltyPoints) : undefined,
        combinable: form.combinable,
        isActive: form.isActive,
      };

      if (isEdit) {
        
        return _axios.put(`/admin/coupon/${id}`, payload);
      } else {
        payload.autoGenerate = false; // We're providing the code
        return _axios.post('/admin/coupon', payload);
      }
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Coupon updated!' : 'Coupon created!');
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      navigate({ to: '/coupons' });
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || err.message || 'Failed to save coupon';
      toast.error(message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (validate()) {
      mutation.mutate();
    }
  };



  if (isPending && id !== 'new') return <CouponFormSkeleton />;

  return (
    <div className=" mx-auto p-4">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate({ to: '/coupons' })}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">
          {isEdit ? 'Edit Coupon' : 'Create New Coupon'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-[4px] shadow grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" >
        {/* COUPON CODE */}
        <div className="flex flex-col gap-1">
          <label className="text-primary font-medium">
            Coupon Code <span className="text-red-600">*</span>
          </label>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Input
                ref={codeRef}
                name="code"
                value={form.code}
                onChange={handleInput}
                placeholder="e.g. FESTIVE25"
                className="font-mono text-lg uppercase"
                // disabled={isEdit}
                readOnly
              />
              {/* {form.code && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(form.code);
                    setCopied(true);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 hover:text-primary"
                  title="Copy code"
                >
                  {copied ? (
                    <span className="text-xs text-green-600 font-medium">Copied!</span>
                  ) : (
                    <Copy size={16} />
                  )}
                </button>
              )} */}
            </div>
            {/* {!isEdit && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={generateCode}
                disabled={isGenerating}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
                Generate Code
              </Button>
            )} */}
          </div>
          {errors.code && <p className="text-red-600 text-sm">{errors.code}</p>}
        </div>

        {/* TITLE */}
        <div className="flex flex-col gap-1">
          <label className="text-primary font-medium">
            Title <span className="text-red-600">*</span>
          </label>
          <Input
            name="title"
            value={form.title}
            onChange={handleInput}
            placeholder="e.g. Festive Season Sale"
          />
          {errors.title && <p className="text-red-600 text-sm">{errors.title}</p>}
        </div>

        {/* DESCRIPTION */}


<div className="flex flex-col gap-1">
  <label className="text-primary font-medium">
    Discount Type <span className="text-red-600">*</span>
  </label>
  <Select 
    key={form.discountType || 'empty-discount'}
    value={form.discountType} 
    onValueChange={(v) => handleSelectChange('discountType', v)}
  >
    <SelectTrigger className='w-full'>
      <SelectValue placeholder="Select discount type" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="percentage">Percentage</SelectItem>
      <SelectItem value="fixed_amount">Fixed Amount</SelectItem>
      <SelectItem value="free_shipping">Free Shipping</SelectItem>
      <SelectItem value="bogo">Buy One Get One</SelectItem>
    </SelectContent>
  </Select>
</div>
          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">
              Discount Value <span className="text-red-600">*</span>
            </label>
            <Input
              name="discountValue"
              value={form.discountValue}
              onChange={handleInput}
              type="number"
              min="0"
              step="0.01"
              placeholder={form.discountType === 'percentage' ? '25' : '100'}
            />
            {errors.discountValue && <p className="text-red-600 text-sm">{errors.discountValue}</p>}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">Minimum Order Value</label>
            <Input
              name="minOrderValue"
              value={form.minOrderValue}
              onChange={handleInput}
              type="number"
              placeholder="0 (no minimum)"
            />
            {errors.minOrderValue && <p className="text-red-600 text-sm">{errors.minOrderValue}</p>}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">Maximum Discount Amount</label>
            <Input
              name="maxDiscountAmount"
              value={form.maxDiscountAmount}
              onChange={handleInput}
              type="number"
              placeholder="0 (no limit)"
            />
            {errors.maxDiscountAmount && <p className="text-red-600 text-sm">{errors.maxDiscountAmount}</p>}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">Total Usage Limit</label>
            <Input
              name="usageLimitTotal"
              value={form.usageLimitTotal}
              onChange={handleInput}
              type="number"
              placeholder="Unlimited"
            />
            {errors.usageLimitTotal && <p className="text-red-600 text-sm">{errors.usageLimitTotal}</p>}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">Usage Limit Per User</label>
            <Input
              name="usageLimitPerUser"
              value={form.usageLimitPerUser}
              onChange={handleInput}
              type="number"
              placeholder="Unlimited"
            />
            {errors.usageLimitPerUser && <p className="text-red-600 text-sm">{errors.usageLimitPerUser}</p>}
          </div>
        {/* USER ELIGIBILITY */}
        <div className="flex flex-col gap-1">
          <label className="text-primary font-medium">User Eligibility</label>
          <Select value={form.userEligibility} onValueChange={(v) => handleSelectChange('userEligibility', v)}>
            <SelectTrigger className='w-full'>
              <SelectValue placeholder="Select user eligibility" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              <SelectItem value="new">New Users Only</SelectItem>
              <SelectItem value="registered">Registered Users Only</SelectItem>
            </SelectContent>
          </Select>
        </div>

          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">
              Start Date <span className="text-red-600">*</span>
            </label>
            <Input
              name="startDate"
              value={form.startDate}
              onChange={handleInput}
              type="date"
            />
            {errors.startDate && <p className="text-red-600 text-sm">{errors.startDate}</p>}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-primary font-medium">End Date</label>
            <Input
              name="endDate"
              value={form.endDate}
              onChange={handleInput}
              type="date"
            />
            {errors.endDate && <p className="text-red-600 text-sm">{errors.endDate}</p>}
          </div>

        {/* LOYALTY POINTS */}
        <div className="flex flex-col gap-1">
          <label className="text-primary font-medium">Loyalty Points Reward</label>
          <Input
            name="loyaltyPoints"
            value={form.loyaltyPoints}
            onChange={handleInput}
            type="number"
            placeholder="0"
          />
          {errors.loyaltyPoints && <p className="text-red-600 text-sm">{errors.loyaltyPoints}</p>}
        </div>

        {/* TOGGLES */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Switch
              checked={form.combinable}
              onCheckedChange={(c) => handleSwitch('combinable', c)}
              className="data-[state=checked]:bg-primary"
            />
            <span className="font-medium">Can be combined with other coupons</span>
          </div>

          { (
            <div className="flex items-center gap-3">
              <Switch
                checked={form.isActive}
                onCheckedChange={(c) => handleSwitch('isActive', c)}
                className="data-[state=checked]:bg-primary"
              />
              <span className="font-medium">Coupon Active</span>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1 col-span-full">
          <label className="text-primary font-medium">Description</label>
          <Textarea
            name="description"
            value={form.description}
            onChange={handleInput}
            placeholder="e.g., Get discount on all festive wear above ₹999"
            rows={3}
          />
          {errors.description && <p className="text-red-600 text-sm">{errors.description}</p>}
        </div>
        {/* SUBMIT */}
        <div className="sticky bottom-4 z-50 flex justify-end w-full col-span-full">
          <Button type="submit" disabled={mutation.isPending} className="rounded-[4px]">
            {mutation.isPending ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEdit ? (
              'Update Coupon'
            ) : (
              'Create Coupon'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}