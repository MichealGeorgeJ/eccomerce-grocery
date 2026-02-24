import {
  ArrowUpDown,
  ChevronLeftCircle,
  Component,
  Home,
  Menu,
  Moon,
  Percent,
  ShoppingCart,
  Slack,
  Sun,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { DynamicBreadcrumb } from './DynamicBreadcrumb'

interface Link {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

// Navigation links
const links: Link[] = [
  { name: 'Dashboard', href: '/', icon: Home },
  // { name: "Users", href: "/users", icon: User },
  { name: 'Categories', href: '/categories', icon: Component },
  { name: 'coupons', href: '/coupons', icon: Percent },
  { name: 'Brands', href: '/brands', icon: Slack },
  { name: 'Products', href: '/products', icon: ShoppingCart },
  { name: 'Orders', href: '/orders', icon: ArrowUpDown },
  {
    name: 'Raise Pickup Request',
    href: '/pickup-request',
    icon: ArrowUpDown,
  },
]

export default function Layout() {
  // State for sidebar mode (icon/default for large screens, open/closed for small)
  const navigate = useNavigate()
  const location = useLocation()
  const [isIconMode, setIsIconMode] = useState<boolean>(
    localStorage.getItem('sidebarMode') === 'icon',
  )
  const [activeMenu, setActiveMenu] = useState<string>('')
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [isLargeScreen, setIsLargeScreen] = useState<boolean>(
    window.innerWidth >= 1024, // Tailwind's 'lg' breakpoint
  )

  const [isDarkMode, setIsDarkMode] = useState<boolean>(
    localStorage.getItem('darkMode') === 'true',
  )

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode)
    localStorage.setItem('darkMode', isDarkMode ? 'false' : 'true')
  }

  // Handle window resize to detect screen size
  useEffect(() => {
    const handleResize = () => {
      setIsLargeScreen(window.innerWidth >= 1024)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Persist sidebar mode for large screens
  useEffect(() => {
    if (isLargeScreen) {
      localStorage.setItem('sidebarMode', isIconMode ? 'icon' : 'default')
    }
  }, [isIconMode, isLargeScreen])

  // Toggle functions
  const toggleSidebar = () => {
    if (isLargeScreen) {
      setIsIconMode(!isIconMode) // Toggle icon/default mode
    } else {
      setIsOpen(!isOpen) // Toggle open/closed
    }
  }

  const handleMenuClick = (path: string) => {
    navigate({
      to: path,
    })
    setActiveMenu(path)
    setIsOpen(false)
  }

  useEffect(() => {
    const activeMenu = location.pathname.split('/')[1]
      ? `/${location.pathname.split('/')[1]}`
      : '/'
    setActiveMenu(activeMenu)
  }, [])

  return (
    <main className={`${isDarkMode ? 'dark bg-background' : ''}`}>
      <aside
        className={`z-50
    min-h-screen bg-primary text-primary-foreground transform fixed transition-all duration-300
    overflow-hidden
    ${
      isLargeScreen
        ? isIconMode
          ? 'w-20'
          : 'w-72'
        : isOpen
          ? 'w-72 opacity-100 pointer-events-auto'
          : 'w-0 p-0 pointer-events-none -translate-x-72 duration-500'
    }
  `}
      >
        <ul className="flex flex-col gap-0 relative">
          {
            <li
              className={`flex items-center absolute top-2 right-0  p-2 m-1 gap-3 rounded-sm cursor-pointer ${isIconMode && isLargeScreen ? 'justify-center' : ''}`}
            >
              {!isLargeScreen && (
                <ChevronLeftCircle
                  className=" right-2 cursor-pointer"
                  onClick={toggleSidebar}
                />
              )}
              {isLargeScreen && !isIconMode && (
                <ChevronLeftCircle
                  className=" right-2 cursor-pointer"
                  onClick={toggleSidebar}
                />
              )}
            </li>
          }
          <li
            className={`flex items-center p-2 m-1 gap-3 rounded-sm min-h-16 cursor-pointer  ${isIconMode && isLargeScreen ? 'justify-center' : ''}`}
          >
            <span>
              {!isIconMode && <img src="/logo.png" alt="" className="" />}
              {isIconMode && isLargeScreen && (
                <Menu
                  className={`cursor-pointer ${isIconMode ? ' top-12 right-0' : ''}`}
                  onClick={toggleSidebar}
                />
              )}
            </span>
            {/* {(!isLargeScreen && isOpen) || (isLargeScreen && !isIconMode) ? (
            <span className="text-lg">LOGO</span>
          ) : null} */}
          </li>
          {/* <Separator /> */}
          {links.map((link, index) => (
            <li
              key={index}
              onClick={() => handleMenuClick(link.href)}
              className={`flex items-center p-2 m-1 gap-3 rounded-sm cursor-pointer hover:bg-secondary-foreground hover:text-secondary ${isIconMode && isLargeScreen ? 'justify-center' : ''} ${activeMenu === link.href ? 'bg-secondary-foreground text-secondary' : ''}`}
            >
              <span>
                <link.icon className="w-6 h-6" />
              </span>
              {(!isLargeScreen && isOpen) || (isLargeScreen && !isIconMode) ? (
                <span className="text-lg">{link.name}</span>
              ) : null}
            </li>
          ))}
        </ul>
        <div className=""></div>
      </aside>

      <header
        className={`h-16 z-45 fixed     flex justify-between bg-muted transform transition-all duration-300 text-muted-foreground p-2 ${isLargeScreen && !isIconMode ? 'ml-72 min-w-[calc(100vw-18rem)] ' : isLargeScreen ? 'ml-20 min-w-[calc(100vw-5rem)]' : ' min-w-full'}`}
      >
        <div className="h-full flex items-center text-primary gap-3">
          {!isLargeScreen && (
            <Menu className="cursor-pointer" onClick={toggleSidebar} />
          )}
          {/* {  isIconMode && isLargeScreen &&
                  <ChevronRightCircle
          className="cursor-pointer" 
          onClick={toggleSidebar}
        />
} */}
          <h1 className="text-3xl capitalize">
            {' '}
            {location.pathname.split('/')[1] !== ''
              ? location.pathname.split('/')[1]
              : 'Dashboard'}{' '}
          </h1>
        </div>
        <div className="h-full flex items-center mr-5">
          <button onClick={toggleDarkMode}>
            {isDarkMode ? (
              <Sun className="w-6 h-6" />
            ) : (
              <Moon className="w-6 h-6" />
            )}
          </button>
        </div>
      </header>

      <main
        className={`relative p-2 pt-16  ${isLargeScreen && !isIconMode ? 'ml-72 ' : isLargeScreen ? 'ml-20 ' : ''}`}
      >
        <div className=" sticky top-16 p-2 bg-background z-40">
          <DynamicBreadcrumb />
        </div>
        <Outlet />
      </main>
    </main>
  )
}
