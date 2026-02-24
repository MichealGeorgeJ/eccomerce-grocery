import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import {   useLocation, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  Contact,
  LogOut,
  MessageCircleQuestionMark,
  ShoppingCart,
  Truck,
} from 'lucide-react'
import { useState } from 'react'
import { useSessionContext } from '@/context/SessionContext'
import { toast } from 'sonner' 
import { _axios } from '@/lib/axios'

export const Route = createFileRoute('/profile/')({
  component: RouteComponent,
})

function RouteComponent() {
  const menu = [
    {
      label: 'Orders History',
      link: '/profile/orders',
      icon: <ShoppingCart />,
    },
    { label: 'Address Management', link: '/profile/address', icon: <Truck /> },
    {
      label: 'FAQs',
      link: '/profile/faq',
      icon: <MessageCircleQuestionMark />,
    },
    { label: 'Support', link: '/profile/support', icon: <Contact /> },
    { label: 'Logout', link: '/logout', icon: <LogOut /> },
  ]
  const router = useRouter()
  const currentPath = router.history.location.pathname
  const isActive = (path: string) => currentPath === path
  const queryClient = useQueryClient()  
  const [showLogoutModal, setShowLogoutModal] = useState(false)
    const [loading, setLoading] = useState(false)
  const session = useSessionContext()


   const handleLogouts = async () => {
    
    try {
      setLoading(true)

      const res = await _axios.post('/admin/auth/logout')

     

      // Clear client-side data
      sessionStorage.clear()
      localStorage.clear()

      // Clear React Query cache
      queryClient.clear()

      toast.success(res.data?.message || 'Logged out successfully')

      setShowLogoutModal(false)

      // HARD redirect to fully reset app state
      window.location.href = '/'
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Logout failed')

      // Even on failure, force local cleanup
      sessionStorage.clear()
      localStorage.clear()
      queryClient.clear()

      window.location.href = '/'
    } finally {
      setLoading(false)
    }
  }
 
  return (
    <>
      {/* For Mobile use */}

      <div className=" bg-white font-jost block lg:hidden">
        <div className="p-4 text-center">
          <h1 className="text-2xl font-medium text-[#3C4242]">Hello Jhanvi</h1>
          <p className="text-sm text-gray-500 mt-1">Welcome to your Account</p>
        </div>

        <nav className="px-2 space-y-1">
          {menu.map((item) => {
            const active = isActive(item.link)

             if (item.label === "Logout") {

              return (
              <div 
                className={`flex items-center gap-4 px-5 py-3.5 rounded-xl text-base font-medium transition-all ${
                  active
                    ? 'bg-[#E8E8E8] text-black'
                    : 'text-[#828999] hover:bg-gray-50'
                }`}
                onClick={() => setShowLogoutModal(true)}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.label}</span>
              </div>
            )

             }else {

              return (
              <Link
                key={item.link}
                to={item.link}
                className={`flex items-center gap-4 px-5 py-3.5 rounded-xl text-base font-medium transition-all ${
                  active
                    ? 'bg-[#E8E8E8] text-black'
                    : 'text-[#828999] hover:bg-gray-50'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            )

             }
            
          })}
        </nav>
      </div>

      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Confirm Logout
            </h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to logout?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowLogoutModal(false)}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleLogouts}
                disabled={loading}
                className="px-4 py-2 bg-[#ef5d23] text-white rounded-md hover:bg-[#e05119] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
