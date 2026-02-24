import { _axios } from '@/lib/axios'
import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Package,
  MapPin,
  CreditCard,
  Clock,
  User,
  Phone,
  Calendar,
  Truck,
  ClosedCaptionIcon,
  CircleX,
  AlertCircle,
} from 'lucide-react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

// Types
interface PriceDetails {
  actualPrice: number
  offerPercentage: number
  strikeAmount: number
  price: number
}

interface VariantDetails {
  _id: string
  priceDetails: PriceDetails
  images: string[]
}

interface ProductDetails {
  _id: string
}

interface OrderItem {
  productId: ProductDetails
  quantity: number
  variantId: VariantDetails
  priceAtPurchase: number
  _id: string
}

interface UserDetails {
  _id: string
  mobile: number
}

interface AddressCopy {
  receiverName: string
  receiverMobile?: string
  reciverMobile?: string
  addressType: string
  flatorHouseno: string
  area: string
  landmark?: string
  pincode: string
  city: string
  state: string
  country: string
}

interface StatusTimeline {
  status: string
  updatedAt: string
  _id: string
}

interface Order {
  _id: string
  userId: UserDetails
  orderId: string
  orderItems: OrderItem[]
  orderStatus: string
  totalAmount: number
  paymentMethod: string
  paymentStatus: string
  deliveryAddress: string
  addressCopy: AddressCopy
  statusTimeline: StatusTimeline[]
  productsTotalAmount: number
  discountAmount: number
  deliveryCharge: number
  taxAmount: number
  createdAt: string
  updatedAt: string
  shipmentId: {
    _id: string
    waybill: string
  }
}

interface OrderResponse {
  success: boolean
  order: Order
}

interface ShipmentFormData {
  weight: string
  shipment_length: string
  shipment_height: string
  shipment_width: string
}

export const Route = createFileRoute('/orders/$id')({
  component: RouteComponent,
  staticData: { title: 'Order Details' },
})

function RouteComponent() {
  const { id } = Route.useParams()
  const [isShipmentDialogOpen, setIsShipmentDialogOpen] = useState(false)
  const [isCreatingShipment, setIsCreatingShipment] = useState(false)
  const [shipmentFormData, setShipmentFormData] = useState<ShipmentFormData>({
    weight: '0.5',
    shipment_length: '10',
    shipment_height: '10',
    shipment_width: '10',
  })
  const [shipmentCancelDialogOpen, setShipmentCancelDialogOpen] =
    useState(false)
  const [shipmentCancelReason, setShipmentCancelReason] = useState('')
  const [isCancelOrderDialogOpen, setIsCancelOrderDialogOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const { data, isLoading, refetch } = useQuery<OrderResponse>({
    queryKey: ['order', id],
    queryFn: async () => {
      const res = await _axios.get(`admin/orders/${id}`)
      return res.data
    },
  })

  const order = data?.order

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      PENDING: 'bg-yellow-500',
      CONFIRMED: 'bg-blue-500',
      SHIPPED: 'bg-indigo-500',
      DELIVERED: 'bg-green-500',
      CANCELLED: 'bg-red-500',
      RETURNED: 'bg-orange-500',
    }
    return colors[status] || 'bg-gray-500'
  }

  const getPaymentStatusColor = (status: string) => {
    return status === 'PAID'
      ? 'bg-green-500'
      : status === 'PENDING'
        ? 'bg-yellow-500'
        : 'bg-red-500'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatDateForShipment = (dateString: string) => {
    return new Date(dateString).toISOString().split('T')[0]
  }

  const handleCreateShipment = async () => {
    if (!order) return

    setIsCreatingShipment(true)
    try {
      const shipmentPayload = {
        orderId: id,
        shipments: [
          {
            order_date: formatDateForShipment(order.createdAt),
            weight: shipmentFormData.weight,
            shipment_length: shipmentFormData.shipment_length,
            shipment_height: shipmentFormData.shipment_height,
            shipment_width: shipmentFormData.shipment_width,
            shipping_mode: 'Surface',
          },
        ],
      }
      const response = await _axios.post('admin/shipments', shipmentPayload)

      if (response.data.status === 'success') {
        refetch()
        toast.success('Shipment created successfully')
        setIsShipmentDialogOpen(false)
      }
    } catch (error: any) {
      console.error('Shipment creation error:', error)
      toast(
        `Failed to create shipment: ${error.response?.data?.message || error.message}`,
      )
    } finally {
      setIsCreatingShipment(false)
    }
  }
  const cancelOrderMutation = useMutation({
    mutationFn: async () => {
      if (!order) throw new Error('Order not found')

      const response = await _axios.post('/admin/orders/cancel-order', {
        orderId: order._id,
        reason: cancelReason || undefined,
        cancelledBy: 'Admin', // You can replace with actual admin name/id if available
      })

      return response.data
    },
    onSuccess: (data) => {
      if (data.status) {
        refetch()
        toast.success(data.message || 'Order cancelled successfully')
        setIsCancelOrderDialogOpen(false)
        setCancelReason('')
      } else {
        toast.error(data.message || 'Failed to cancel order')
      }
    },
    onError: (error: any) => {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to cancel order'
      toast.error(message)
    },
  })

  // Helper to determine if cancel button should be disabled
  const canCancelOrder = () => {
    if (!order) return false

    const status = order.orderStatus
    if (status === 'CANCELLED' || status === 'DELIVERED') return false

    // If there's a shipment, check its status (based on your backend logic)
    if (order.shipmentId) {
      // You might want to fetch shipment status separately, but based on your backend:
      // Cannot cancel if PICKUP_SCHEDULED, IN_TRANSIT, OUT_FOR_DELIVERY
      // For simplicity here, we just disable if SHIPPED (conservative)
      if (status === 'SHIPPED') return false
    }
    return true
  }
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      const response = await _axios.post('/admin/shipments/cancel-shipment', {
        waybill: order?.shipmentId?.waybill,
        reason: shipmentCancelReason || undefined,
        orderId: id,
      })
      console.log(response, 'cancel response')
      // Axios throws on non-2xx responses by default, so we can rely on catch block
      // But if you want to handle specific cases:
      return response.data
    },
    onSuccess: (data) => {
      refetch()
      toast.success(data?.message || 'Shipment cancelled successfully')
      setShipmentCancelDialogOpen(false)
    },
    onError: (error: any) => {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to cancel shipment'
      toast.error(message)
    },
  })
  const updateFormData = (field: keyof ShipmentFormData, value: string) => {
    setShipmentFormData((prev) => ({ ...prev, [field]: value }))
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading order details...</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-700">
            Order Not Found
          </h2>
          <p className="text-gray-500 mt-2">
            The order you're looking for doesn't exist.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Order Details
            </h1>
            <Badge
              className={`${getStatusColor(order.orderStatus)} text-white`}
            >
              {order.orderStatus}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <span className="font-mono font-medium text-xl">
              {order.orderId}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {order?.shipmentId !== null ? (
            <Button
              onClick={() => setShipmentCancelDialogOpen(true)}
              className="w-full md:w-auto"
            >
              <CircleX className="h-4 w-4 mr-2" />
              Cancel Shipment
            </Button>
          ) : (
            <Button
              onClick={() => setIsShipmentDialogOpen(true)}
              className="w-full md:w-auto"
              disabled={
                order.orderStatus === 'SHIPPED' ||
                order.orderStatus === 'DELIVERED' ||
                order.orderStatus === 'CANCELLED'
              }
            >
              <Truck className="h-4 w-4 mr-2" />
              Create Shipment
            </Button>
          )}
          <Button
            variant="destructive"
            onClick={() => setIsCancelOrderDialogOpen(true)}
            disabled={!canCancelOrder()}
            className="w-full md:w-auto"
          >
            <AlertCircle className="h-4 w-4 mr-2" />
            Cancel Order
          </Button>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(order.createdAt)}</span>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Total Amount</div>
            <div className="text-2xl font-bold text-gray-900">
              ₹{order.totalAmount?.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Order Items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Order Items ({order.orderItems.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.orderItems.map((item) => (
                <div
                  key={item._id}
                  className="flex gap-4 p-4 bg-gray-50 rounded-lg"
                >
                  <div className="shrink-0">
                    <img
                      src={item.variantId.images[0]}
                      alt="Product"
                      className="h-24 w-24 object-cover rounded-lg border"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="text-sm text-gray-500">Product ID</p>
                        <p className="font-mono text-sm text-gray-900">
                          {item.productId._id}
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0">
                        Qty: {item.quantity}
                      </Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-500">Actual Price:</span>
                        <span className="ml-2 line-through text-gray-400">
                          ₹{item.variantId.priceDetails.actualPrice}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Offer:</span>
                        <span className="ml-2 text-green-600 font-medium">
                          {item.variantId.priceDetails.offerPercentage}% OFF
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Price:</span>
                        <span className="ml-2 font-semibold text-gray-900">
                          ₹{item.priceAtPurchase}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Total:</span>
                        <span className="ml-2 font-bold text-gray-900">
                          ₹{item.priceAtPurchase * item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Status Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Status Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.statusTimeline.map((timeline, index) => (
                  <div key={timeline._id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`h-3 w-3 rounded-full ${getStatusColor(timeline.status)}`}
                      />
                      {index !== order.statusTimeline.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-300 mt-1" />
                      )}
                    </div>
                    <div className="pb-4 flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <Badge
                            className={`${getStatusColor(timeline.status)} text-white mb-1`}
                          >
                            {timeline.status}
                          </Badge>
                          <p className="text-sm text-gray-500">
                            {formatDate(timeline.updatedAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Customer & Payment Info */}
        <div className="space-y-6">
          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Customer Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-gray-500" />
                <span className="text-gray-500">User ID:</span>
                <span className="font-mono text-gray-900">
                  {order.userId._id}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-gray-500" />
                <span className="text-gray-500">Mobile:</span>
                <span className="font-medium text-gray-900">
                  {order.userId.mobile}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Payment Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-sm">Method</span>
                <Badge variant="outline" className="font-medium">
                  {order.paymentMethod}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-sm">Status</span>
                <Badge
                  className={`${getPaymentStatusColor(order.paymentStatus)} text-white`}
                >
                  {order.paymentStatus}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-sm">Sub Total</span>
                <span className="text-black">
                  ₹ {order.productsTotalAmount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-sm">Tax Amount</span>
                <span className="text-black">
                  ₹ {order.taxAmount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-sm">Delivery Charge</span>
                <span className="text-black">
                  ₹ {order.deliveryCharge.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-sm">Discount</span>
                <span className="text-black">
                  ₹ {order.discountAmount?.toFixed(2)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between items-center text-lg font-semibold">
                <span>Total</span>
                <span>₹{order?.totalAmount?.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Address Type */}
              <Badge variant="outline" className="w-fit">
                {order?.addressCopy?.addressType}
              </Badge>

              {/* Receiver Info */}
              <div className="text-sm">
                <p className="font-semibold text-gray-900">
                  {order?.addressCopy?.receiverName}
                </p>

                <p className="text-gray-600">
                  {order?.addressCopy?.receiverMobile ||
                    order?.addressCopy?.reciverMobile}
                </p>

                {/* Address Paragraph */}
                <p className="mt-2 text-gray-700 leading-relaxed">
                  {order?.addressCopy?.flatorHouseno}, {order?.addressCopy.area}
                  {order.addressCopy.landmark && (
                    <>
                      <br />
                      <span className="text-gray-500">
                        Landmark: {order.addressCopy.landmark}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Shipment Creation Dialog */}
      <Dialog
        open={isShipmentDialogOpen}
        onOpenChange={setIsShipmentDialogOpen}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Shipment for Order {order.orderId}</DialogTitle>
            <DialogDescription>
              Fill in the required shipping details to create a shipment with
              Delhivery
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Delivery Address Section */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">
                Delivery Address (Auto-filled)
              </h3>
              {/* <div className="p-3 bg-gray-50 rounded-md text-sm space-y-1">
                <p>
                  <strong>Name:</strong> {order.addressCopy.receiverName}
                </p>
                <p>
                  <strong>Phone:</strong>{' '}
                  {order.addressCopy.receiverMobile ||
                    order.addressCopy.reciverMobile ||
                    order.userId.mobile}
                </p>
                <p>
                  <strong>Address:</strong> {order.addressCopy.flatorHouseno},{' '}
                  {order.addressCopy.area}
                </p>
                {order.addressCopy.landmark && (
                  <p>
                    <strong>Landmark:</strong> {order.addressCopy.landmark}
                  </p>
                )}
                {order.addressCopy.pincode && (
                  <p>
                    <strong>Pincode:</strong> {order.addressCopy.pincode}
                  </p>
                )}
                {order.addressCopy.city && (
                  <p>
                    <strong>City:</strong> {order.addressCopy.city}
                  </p>
                )}
                {order.addressCopy.state && (
                  <p>
                    <strong>State:</strong> {order.addressCopy.state}
                  </p>
                )}
                {order.addressCopy.country && (
                  <p>
                    <strong>Country:</strong> {order.addressCopy.country}
                  </p>
                )}
              </div> */}
              <div className="p-3 bg-gray-50 rounded-md text-sm space-y-2">
                {/* Name */}
                <p className="font-semibold text-gray-900">
                  {order.addressCopy.receiverName}
                </p>

                {/* Phone */}
                <p className="text-gray-600">
                  {order.addressCopy.receiverMobile ||
                    order.addressCopy.reciverMobile ||
                    order.userId.mobile}
                </p>

                {/* Address Paragraph */}
                <p className="mt-1 text-gray-700 leading-relaxed">
                  {[
                    order.addressCopy.flatorHouseno,
                    order.addressCopy.area,
                    order.addressCopy.landmark &&
                      `Landmark: ${order.addressCopy.landmark}`,
                    order.addressCopy.city,
                    order.addressCopy.state,
                    order.addressCopy.pincode,
                    order.addressCopy.country,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>

            <Separator />

            {/* Package Details */}
            <h3 className="font-semibold text-sm">Package Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (gm) *</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  placeholder="0.5"
                  value={shipmentFormData.weight}
                  onChange={(e) => updateFormData('weight', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="length">Length (cm) *</Label>
                <Input
                  id="length"
                  type="number"
                  placeholder="10"
                  value={shipmentFormData.shipment_length}
                  onChange={(e) =>
                    updateFormData('shipment_length', e.target.value)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="width">Width (cm) *</Label>
                <Input
                  id="width"
                  type="number"
                  placeholder="10"
                  value={shipmentFormData.shipment_width}
                  onChange={(e) =>
                    updateFormData('shipment_width', e.target.value)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Height (cm) *</Label>
                <Input
                  id="height"
                  type="number"
                  placeholder="10"
                  value={shipmentFormData.shipment_height}
                  onChange={(e) =>
                    updateFormData('shipment_height', e.target.value)
                  }
                />
              </div>
            </div>

            <Separator />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsShipmentDialogOpen(false)}
              disabled={isCreatingShipment}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateShipment}
              disabled={isCreatingShipment}
            >
              {isCreatingShipment ? 'Creating...' : 'Create Shipment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={shipmentCancelDialogOpen}
        onOpenChange={setShipmentCancelDialogOpen}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cancel Shipment for Order {order.orderId}</DialogTitle>
            <DialogDescription>
              This will cancel the shipment with Delhivery (Waybill:{' '}
              {order?.shipmentId?.waybill}). Provide a reason for internal
              records (optional but recommended).
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <h3 className="font-semibold text-sm">Cancellation Details</h3>
            <div className="space-y-2">
              <Label htmlFor="cancelReason">Cancel Reason (Optional)</Label>
              <Input
                id="cancelReason"
                type="text"
                placeholder="e.g., Customer changed mind, Wrong address"
                value={shipmentCancelReason}
                onChange={(e) => setShipmentCancelReason(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShipmentCancelDialogOpen(false)}
              disabled={isPending}
            >
              Close
            </Button>
            <Button onClick={() => mutate()} disabled={isPending}>
              {isPending ? 'Cancelling...' : 'Confirm Cancel Shipment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={isCancelOrderDialogOpen}
        onOpenChange={setIsCancelOrderDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Order {order?.orderId}</DialogTitle>
            <DialogDescription>
              This action will cancel the order permanently.
              {order?.shipmentId &&
                ' The associated shipment will also be cancelled if possible.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="cancel-reason">
                Reason for cancellation (Optional)
              </Label>
              <Input
                id="cancel-reason"
                placeholder="e.g. Customer requested, out of stock, wrong address"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              <p className="text-sm text-gray-500">
                This reason will be recorded for internal tracking.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCancelOrderDialogOpen(false)
                setCancelReason('')
              }}
              disabled={cancelOrderMutation.isPending}
            >
              Close
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelOrderMutation.mutate()}
              disabled={cancelOrderMutation.isPending}
            >
              {cancelOrderMutation.isPending
                ? 'Cancelling...'
                : 'Confirm Cancel Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
