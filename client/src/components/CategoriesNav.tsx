import { _axios } from '@/lib/axios'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import React, { useState } from 'react'

// Type definitions
interface Category {
  id: string
  name: string
  slug: string
  image: string
}

interface PaginationMeta {
  currentPage: number
  limit: number
  totalCount: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

interface CategoriesResponse {
  categories: Category[]
  pagination: PaginationMeta
  status: string
}

export default function CategoriesNav() {
  const navigate = useNavigate()
  const [isSideBarOpen, setIsSideBarOpen] = useState(false)

  // Fetch categories from API
  const { data: categoriesData, isLoading } = useQuery<CategoriesResponse>({
    queryKey: ['nav-categories'],
    queryFn: async () => {
      // Fetch first 10 categories for navigation (adjust limit as needed)
      const res = await _axios.get<CategoriesResponse>(
        'user/categories/all?page=1&limit=10'
      )
      return res.data
    },
  })

  const handleNavigation = (slug: string, name: string) => {
const encodedCategory = encodeURIComponent(name);
  navigate({
    to: `/products?category=${encodedCategory}`,
  });
    setIsSideBarOpen(false)
  }

  const getCurrentCategory = () => {
    if (location.pathname === '/products') {
      let searchParams: URLSearchParams
      if (typeof location.search === 'string') {
        searchParams = new URLSearchParams(location.search)
      } else if (location.search && typeof location.search === 'object') {
        const entries = Object.entries(location.search)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]) as [string, string][]
        searchParams = new URLSearchParams(entries)
      } else {
        searchParams = new URLSearchParams()
      }
      return searchParams.get('category')?.toLowerCase() ?? null
    }
    return null
  }

  const currentCategory = getCurrentCategory()

  const isActive = (name: string) => {
    return currentCategory === name.toLowerCase()
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="hidden lg:flex justify-center bg-[#F8F8F8] py-2">
        <div className="flex gap-3">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-8 w-20 bg-gray-200 animate-pulse rounded"
            />
          ))}
        </div>
      </div>
    )
  }

  // Get categories from API response
  const categories = categoriesData?.categories ?? []

  return (
    <ul className="gap-3 hidden lg:flex  xl:justify-center bg-[#F8F8F8] overflow-x-auto scrollbar-hidden">
      {categories.map((category) => {
        const active = isActive(category.name)
        return (
          <li
            key={category.id}
            onClick={() => handleNavigation(category.slug, category.name)}
             className={`
                  text-[#1F1F1F] text-[16px] p-1.5 font-sans font-normal 
                  cursor-pointer transition-all duration-200 whitespace-nowrap 
                {item.icon && (
                  ${active ? 'text-[#ef5d23] ' : ' hover:text-[#ef5d23] '}
                )}
                `}
          >
            {category.name} 
          </li>
        )
      })}
    </ul>
  )
}