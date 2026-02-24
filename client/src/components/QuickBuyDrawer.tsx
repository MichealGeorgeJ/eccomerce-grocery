/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react'
import { _axios } from '@/lib/axios'
import AddressDrawer from './AddressDrawer'
import { useSessionContext } from '@/context/SessionContext'
import { toast } from 'sonner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { X, Loader2 } from 'lucide-react'

import type { QuickBuyProduct } from '@/context/QuickBuy-Context'

interface availableSizes {
  size: string
  _id: string
}

interface CartItem {
  _id: string
  userId: string
  productId: {
    _id: string
    brandName: string
    productName: string
    pattern: string
    gst?: number
  }
  variantId?: {
    _id: string
    priceDetails?: {
      price: number
      strikeAmount: number
    }
    size: string
    color: string
    images: string[]
  }
  quantity: number
  availableSizes: availableSizes[]
}

interface CartTotals {
  subtotal: number
  tax: number
  totalPrice: number
  deliveryCharge: number
}

interface Address {
  _id: string
  receiverName: string
  receiverMobile: string
  flatorHouseno: string
  area: string
  landmark?: string
  addressType: string
  isPrimaryAddress: boolean
}

type QuickBuyDrawerProps = {
  isOpen: boolean
  onClose: () => void
  product?: QuickBuyProduct | null
}

const QuickBuyDrawer: React.FC<QuickBuyDrawerProps> = ({
  isOpen,
  onClose,
  product,
}) => {
 
   

  const renderCartItems = () => (
    <div className="divide-y divide-gray-100">
      
    </div>
  )

  return (
    <> 
    </>
  )
}

export default QuickBuyDrawer
