// import OrderProductList from '@/components/order/OrderProductList'
import OrderProductList from '@/components/order/OrderProductList'
import OrderTracker from '@/components/order/OrderTimeLine'
import { Button } from '@/components/ui/button'
import { _axios } from '@/lib/axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { format } from 'date-fns'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { ArrowLeft } from 'lucide-react'
export const Route = createFileRoute('/order/$id')({
  component: RouteComponent,
})

function RouteComponent() {
  const { id: orderId } = Route.useParams()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['view-single-order', orderId],
    queryFn: async () => {
      // Note: You had a hardcoded ID here — assuming you want to use the dynamic orderId
      const res = await _axios.get(`/user/orders/${orderId}`)
      return res.data.order // API returns { success: true, order: { ... } }
    },
    enabled: !!orderId,
    staleTime: 5 * 60 * 1000,
  })

  const cancelOrderMutation = useMutation({
    mutationFn: async () => {
      if (!data?._id || !data?.userId) throw new Error('Invalid order data')

      const res = await _axios.post('/user/orders/cancel-order', {
        orderId: data._id,
        reason: cancelReason || undefined,
        userId: data.userId, // assuming userId is available in order data
      })

      return res.data
    },
    onSuccess: (response) => {
      if (response.status) {
        toast.success(response.message || 'Order cancelled successfully')
        // Invalidate and refetch the order to reflect new status
        queryClient.invalidateQueries({
          queryKey: ['view-single-order', orderId],
        })
        // Also invalidate orders list if you have one
        queryClient.invalidateQueries({ queryKey: ['user-orders'] })
        setIsCancelDialogOpen(false)
        setCancelReason('')
      } else {
        toast.error(response.message || 'Failed to cancel order')
      }
    },
    onError: (err: any) => {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Failed to cancel order. Please try again.'
      toast.error(message)
    },
  })
  const handleClickBack = () => {
    router.history.back()
  }

  if (isLoading)
    return <div className="p-8 text-center">Loading order details...</div>
  if (error || !data)
    return (
      <div className="p-8 text-center text-red-600">Failed to load order</div>
    )

  const order = data // this is the full order object from your JSON

  const orderDate = format(new Date(order.createdAt), 'MMM d, yyyy')
  const estimatedDelivery = 'Friday, 28 Nov 2025' // You can calculate this based on logic if needed
  const canCancel =
    order.orderStatus !== 'CANCELLED' &&
    order.orderStatus !== 'DELIVERED' &&
    !order.shipmentId // As per your backend: no cancellation after shipment created

  return (
    <div className=" bg-muted/30 p-4 md:p-6 font-jost">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4 flex items-center justify-between md:hidden">
          <span className="text-sm font-medium text-muted-foreground">
            {order.orderId}
          </span>
        </div>

        {/* Desktop Header */}
        <div className=" hidden items-center justify-between md:flex">
          <div className=" ">
            <div className="">
              <Button onClick={handleClickBack} className="p-2 bg-[#ef5d23] text-white rounded-sm hover:bg-[#ef5d23] transition font-normal font-serif mb-4" onClick={() => window.history.back()}>
                <ArrowLeft className='w-5 h-5'  />
              </Button>
            </div>
            <div className="flex items-center gap-2 text-base">
                          <a href="#" className="text-primary hover:underline">
              Order History
            </a>
            <span className="text-muted-foreground">/ {order.orderId}</span>
            </div>

          </div>
          <div className="flex gap-2">
            {/* <button className="py-1.5 cursor-pointer px-4  text-primary font-normal transition rounded text-[14px] font-serif">
              Return Order
            </button> */}
            
            <Button
              onClick={() => setIsCancelDialogOpen(true)}
              disabled={!canCancel || cancelOrderMutation.isPending}
              className="py-1.5 px-4 text-[14px] bg-[#ef5d23] text-white rounded hover:bg-[#ef5d23] transition font-normal font-serif"
            >
              {cancelOrderMutation.isPending ? 'Cancelling...' : 'Cancel Order'}
            </Button>
            {/* <button className="py-1.5 cursor-pointer px-4 text-[14px] bg-[#0E3051] font-serif text-white rounded hover:bg-[#0a2642] transition font-normal ">
              Cancel
            </button> */}
          </div>
        </div>
        <div className="pt-3 items-center justify-between flex">
          <div className="flex items-center gap-2 text-base">
            <div className="text-[#828999]">
              Order Placed:<span className="text-black">{orderDate}</span>
            </div>
            <span className="text-muted-foreground">|</span>
            <div className="text-[#329911] font-medium flex gap-3">
              <img src="/design-icons/delivery-truck.svg" alt="" className="" />{' '}
              Estimated Delivery: {estimatedDelivery}
            </div>
          </div>
        </div>
        <OrderTracker
          statusTimeline={order.statusTimeline}
          currentStatus={order.orderStatus}
        />

        <OrderProductList order={order} />
      </div>
      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Order {order.orderId}?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Your order will be cancelled
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for cancellation (optional)</Label>
              <Input
                id="reason"
                placeholder="e.g. Changed my mind, ordered by mistake"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                This helps us improve our service.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCancelDialogOpen(false)
                setCancelReason('')
              }}
              disabled={cancelOrderMutation.isPending}
            >
              Keep Order
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelOrderMutation.mutate()}
              disabled={cancelOrderMutation.isPending}
            >
              {cancelOrderMutation.isPending
                ? 'Cancelling...'
                : 'Yes, Cancel Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
