import React, { useState, useCallback, useRef, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Heart, Minus, Plus, ShoppingCart, Eye } from 'lucide-react'
import { _axios } from '@/lib/axios'
import { useSessionContext } from '@/context/SessionContext'
import { useCartContext } from '@/context/CartContext'
import LoginModal from './Loginpage'
import QuickViewModal from './QuickViewModal'
import { cn } from '@/lib/utils'

interface PriceDetails {
  actualPrice: number
  offerPercentage: number
  strikeAmount: number
  price: number
}

interface Variant {
  _id: string
  productId: string
  color: string
  size: string
  stock: number
  priceDetails: PriceDetails
  images: string[]
  sku: string
  isActive: boolean
  isPrimary: boolean
  isAddedToCart?: boolean
  quantity?: number
}

interface Product {
  _id: string
  brandName: string
  category: string
  productCode: string
  productName: string
  description: string
  ratings: number
  primaryVariant: Variant
  variants?: Variant[]
  totalVariants: number
  isFavourite?: boolean
}

interface ProductCardProps {
  product: Product,
  className?: string
}

interface AddToCartBody {
  productId: string
  quantity: number
  userId: string
  variantId: string
}

// Cart Item from API
interface CartItemFromAPI {
  _id: string
  userId: string
  productId: {
    _id: string
    productName: string
    [key: string]: any
  }
  variantId: {
    _id: string
    [key: string]: any
  }
  quantity: number
  createdAt: string
  updatedAt: string
}

// Favorite Item from API
interface FavoriteItemFromAPI {
  _id: string
  [key: string]: any
  productId?: string // Sometimes it's just the ID string
}

const ProductCard: React.FC<ProductCardProps> = ({ product, className }) => {
  const navigate = useNavigate()
  const session = useSessionContext()
  const { setCartOpen } = useCartContext()
  const queryClient = useQueryClient()

  // States
  const [selectedVariant, setSelectedVariant] = useState<Variant>(product.primaryVariant)
  const [showLogin, setShowLogin] = useState(false)
  const [isFavourite, setIsFavourite] = useState(product.isFavourite || false)
  const [localQuantity, setLocalQuantity] = useState(0)
  const [showQuantityControl, setShowQuantityControl] = useState(false)
  const [showQuickView, setShowQuickView] = useState(false)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  const variant = selectedVariant || product.primaryVariant

  if (!variant || !variant.images?.length || !variant.priceDetails) {
    return null
  }

  // ===== CART DATA FETCH =====
  const { data: cartData } = useQuery({
    queryKey: ['cart', session?._id],
    queryFn: async () => {
      if (!session?._id) return []
      try {
        const res = await _axios.get(`/user/cart/${session._id}`)
        // Handle the API response structure with nested objects
        return res.data.data || []
      } catch (error) {
        console.error('Error fetching cart:', error)
        return []
      }
    },
    enabled: !!session?._id,
    staleTime: 1000 * 60 * 5,
  })

  // ===== WISHLIST DATA FETCH =====
  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist', session?._id],
    queryFn: async () => {
      if (!session?._id) return []
      try {
        const res = await _axios.get(
          `/user/favorites?page=1&limit=100&userId=${session._id}`
        )
        return res.data.data || []
      } catch (error) {
        console.error('Error fetching wishlist:', error)
        return []
      }
    },
    enabled: !!session?._id,
    staleTime: 1000 * 60 * 5,
  })

  // Find cart item for selected variant
  const cartItem = (cartData as CartItemFromAPI[])?.find((item: CartItemFromAPI) => {
    // Handle nested productId and variantId objects
    const itemProductId = typeof item.productId === 'object' 
      ? item.productId._id 
      : item.productId
    
    const itemVariantId = typeof item.variantId === 'object' 
      ? item.variantId._id 
      : item.variantId

    return (
      itemProductId === product._id && 
      itemVariantId === selectedVariant._id
    )
  })

  // Check if product is in wishlist
  const isInWishlist = (wishlistData as FavoriteItemFromAPI[])?.some((item: FavoriteItemFromAPI) => {
    // Handle both object format and simple _id format
    if (typeof item === 'string') {
      return item === product._id
    }
    
    // Check multiple possible ID fields
    const itemId = (item as any)._id || (item as any).productId || item
    return itemId === product._id
  })

  // Sync local quantity with cart data
  useEffect(() => {
    if (cartItem && cartItem.quantity > 0) {
      setLocalQuantity(cartItem.quantity)
      setShowQuantityControl(true)
    } else {
      setLocalQuantity(0)
      setShowQuantityControl(false)
    }
  }, [cartItem])

  // Sync wishlist state
  useEffect(() => {
    setIsFavourite(isInWishlist || false)
  }, [isInWishlist])

  // Add to Cart Mutation
  const addToCartMutation = useMutation({
    mutationKey: ['addToCart'],
    mutationFn: async (data: AddToCartBody) => {
      const res = await _axios.post('/user/cart', data)
      return res
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['cart', session?._id],
      })
      queryClient.invalidateQueries({ queryKey: ['cart-count'] })
      toast.success('Product added to cart')
      setShowQuantityControl(true)
      setLocalQuantity(1)
      // setCartOpen?.(true)
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to add product to cart')
    },
  })

  // Update Quantity Mutation
const updateQuantityMutation = useMutation({
  mutationKey: ['updateQuantity'],
  mutationFn: async (payload: any) => {
    const { quantity, ...rest } = payload;
    
    // If quantity is 0, delete the item instead of updating
    if (quantity === 0) {
      return await _axios.delete(`/user/cart/${cartItem?._id}`);
    }
    
    // Otherwise update normally
    const res = await _axios.patch(`/user/cart`, payload);
    return res;
  },
  onSuccess: (data, variables) => {
    // Invalidate both cart data and cart count
    queryClient.invalidateQueries({
      queryKey: ['cart', session?._id],
    });
    queryClient.invalidateQueries({ 
      queryKey: ['cart-count'] 
    });
    
    // Show appropriate message
    if (variables.quantity === 0) {
      toast.success('Item removed from cart');
    }
  },
  onError: (err: any) => {
    toast.error(err.message || 'Failed to update cart');
    // Revert to previous quantity on error
    if (cartItem) {
      setLocalQuantity(cartItem.quantity);
    } else {
      setLocalQuantity(0);
      setShowQuantityControl(false);
    }
  },
});

  // Add to Favourite Mutation
  const addToFavouriteMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await _axios.post('/user/favorites', {
        productId,
        userId: session?._id,
      })
      return res.data
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({
        queryKey: ['wishlist', { page: 1, userId: session?._id }],
      })
      toast.success(data?.message || 'Updated favorites')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to update favorites')
    },
  })

  // Debounced quantity update
  const debouncedUpdateQuantity = useCallback(
    (newQuantity: number) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }

      debounceTimerRef.current = setTimeout(() => {
        const payload = {
          userId: session?._id,
          productId: product._id,
          variantId: selectedVariant._id,
          quantity: newQuantity,
        }
        updateQuantityMutation.mutate(payload)
      }, 400)
    },
    [session?._id, product._id, selectedVariant._id, updateQuantityMutation],
  )

  // Cleanup
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  // Handlers
  const checkAuthentication = () => {
    if (!session?._id) {
      setShowLogin(true)
      return false
    }
    return true
  }

  const handleProductClick = () => {
    navigate({
      to: `/products/${product._id}`,
    })
  }

  const handleVariantChange = (e: React.MouseEvent, newVariant: Variant) => {
    e.stopPropagation()
    setSelectedVariant(newVariant)
  }

  const handleQuantityClick = (type: 'increment' | 'decrement') => {
    if (!checkAuthentication()) return

    const maxStock = Math.min(selectedVariant.stock, 10)
    const newQuantity =
      type === 'increment'
        ? Math.min(localQuantity + 1, maxStock)
        : Math.max(localQuantity - 1, 0)

    if (newQuantity === localQuantity) return

    setLocalQuantity(newQuantity)

    if (newQuantity === 0) {
      // Remove from cart
      updateQuantityMutation.mutate({
        userId: session?._id,
        productId: product._id,
        variantId: selectedVariant._id,
        quantity: 0,
      })
      setShowQuantityControl(false)
    } else {
      debouncedUpdateQuantity(newQuantity)
    }
  }

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!checkAuthentication()) return

    if (selectedVariant.stock === 0) {
      toast.error('Product is out of stock')
      return
    }

    const data: AddToCartBody = {
      userId: session?._id ?? '',
      productId: product._id,
      variantId: selectedVariant._id,
      quantity: 1,
    }

    addToCartMutation.mutate(data)
  }

  const handleFavouriteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!checkAuthentication()) return
    addToFavouriteMutation.mutate(product._id)
  }

  const handleQuickViewClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowQuickView(true)
  }

  // Computed values
  const { images, priceDetails, size, stock } = variant
  const { price, strikeAmount, offerPercentage } = priceDetails
  const hasDiscount = offerPercentage > 0 && strikeAmount > price
  const isOutOfStock = stock <= 0
  const availableSizes = product.variants?.filter((v) => v.isActive) || [variant]

  return (
    <>
      <div
        onClick={handleProductClick}
        className={cn(`group relative w-full font-sans cursor-pointer
          border border-gray-200
          rounded-xl bg-white
          p-1 sm:p-2
          shadow-sm
          hover:shadow-md
          transition-all duration-300`, className)}
      >
        {/* Image Container */}
        <div className="aspect-square bg-gray-50 overflow-hidden relative rounded-lg">
          <img
            src={images[0]}
            alt={product.productName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />

          {/* Out of Stock Overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white font-semibold text-sm">Out of Stock</span>
            </div>
          )}

          {/* Top Right Actions - Favorite, Quick View */}
          <div className="absolute top-3 right-3 flex flex-col gap-2 z-10">
            {/* Favorite Button */}
            <button
              onClick={handleFavouriteClick}
              className="w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-110"
              aria-label="Add to favorites"
              title={isFavourite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <img
                src={isFavourite ? '/design-icons/red-heart.svg' : '/design-icons/heart1.svg'}
                alt="Favorite"
                className="w-4 h-4"
              />
            </button>

            {/* Quick View Button */}
            {/* <button
              onClick={handleQuickViewClick}
              className="w-10 h-10 rounded-full bg-[#ef5d23] hover:bg-[#d84a1a] flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-110 text-white"
              aria-label="Quick view"
              title="Quick view product details"
            >
              <Eye size={18} />
            </button> */}
          </div>

          {/* Quick View Button (Desktop Hover) - Optional Additional Placement */}
          <div className="absolute hidden w-full bottom-3 md:flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <Button
              onClick={handleQuickViewClick}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all 
              disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 
              shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] 
              aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive bg-[#ef5d23] 
              text-primary-foreground px-4 py-2 has-[>svg]:px-3 rounded-none w-[90%] 
              hover:bg-[#d84a1a] cursor-pointer h-7 font-sans text-[14px] font-normal"
              disabled={isOutOfStock}
            >
              Quick View
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="mt-3 flex flex-col gap-1.5">
          {/* Product Name */}
          <h3 className="text-gray-900 font-medium capitalize text-sm md:text-base line-clamp-1">
            {product.productName}
          </h3>
          {/* Size Display */}
          <p className="text-xs md:text-sm text-gray-600 font-normal">{size}</p>

          {/* Size Variants */}
         <div className="flex flex-wrap gap-2 mt-1 min-h-[32px] will-change-auto">
          {availableSizes.length > 1 &&
            availableSizes.map((v) => (
              <button
                key={v._id}
                onClick={(e) => handleVariantChange(e, v)}
                className={`px-3 h-7 text-xs rounded-sm border transition-all flex items-center justify-center ${
                  v._id === selectedVariant._id
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                }`}
              >
                {v.size}
              </button>

            ))}
        </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between   gap-2">
            {/* LEFT: Price + Discount (one line) */}
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-gray-900 font-semibold text-base md:text-lg">
                ₹{price.toLocaleString('en-IN')}
              </span>

              {hasDiscount && (
                <>
                  <span className="text-gray-400 text-sm line-through">
                    ₹{strikeAmount.toLocaleString('en-IN')}
                  </span>
                  {/* <span className="text-red-600 text-xs font-medium bg-red-50 px-2 py-0.5 rounded">
                    {offerPercentage}% OFF
                  </span> */}
                </>
              )}
            </div>

            {/* RIGHT: Add / Quantity */}
            <div className="w-[72px] flex shrink-0 ml-auto justify-end">
              {showQuantityControl && localQuantity > 0 ? (
                <div className="flex items-center bg-[#ef5d23] rounded-lg h-9 w-full">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleQuantityClick('decrement')
                    }}
                    className="w-8 h-8 flex items-center justify-center text-[#fff]"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="flex-1 text-center text-sm font-medium text-[#fff]">
                    {localQuantity}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleQuantityClick('increment')
                    }}
                    className="w-8 h-8 flex items-center justify-center text-[#fff]"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className="w-full   text-white text-sm rounded-lg
                   disabled:bg-gray-300
                  py-2 flex items-center justify-center gap-2 border border-[#ef5d23] transition-all duration-300 " style={{ color : "#ef5d23" }}
                > 
                  <span  >+ </span>Add
                </button>
              )}
            </div>
          </div>

          {/* Stock Warning */}
          {stock > 0 && stock <= 10 && (
            <span className="text-[10px] md:text-xs text-orange-600 font-medium">
              Only {stock} left in stock
            </span>
          )}
        </div>
      </div>

      {/* Quick View Modal */}
      {showQuickView && (
        <QuickViewModal
          productId={product._id}
          open={showQuickView}
          onClose={() => setShowQuickView(false)}
        />
      )}

      {/* Login Modal */}
      {showLogin && (
        <LoginModal open={showLogin} onClose={() => setShowLogin(false)} />
      )}
    </>
  )
}

export default ProductCard