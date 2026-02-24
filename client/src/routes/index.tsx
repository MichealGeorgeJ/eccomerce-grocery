import Banner from '@/components/Banner'
import ExploreCards from '@/components/ExploreCards'
import FooterBanner from '@/components/FooterBanner'
import HomePageOfferProducts from '@/components/HomePageOfferProducts'
import HomePageProducts from '@/components/HomePageProducts'
import Icons from '@/components/Icons'
import ProductCategories from '@/components/ProductCategories'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
  <div>
     <Banner />
     <Icons />
     <ProductCategories />
     <HomePageOfferProducts />
     <ExploreCards />
     <HomePageProducts />
     <FooterBanner />
     
  </div>
  )
}
