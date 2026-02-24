import { useNavigate } from "@tanstack/react-router";

export default function Footer() {
  const navigate = useNavigate()
  const scrollToTop = () => {
    navigate({to: '/' })
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <footer className="w-[90%] mx-auto font-serif mt-8 py-3 lg:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-0">
        {/* Brand Section */}
        <div className="lg:col-span-2 lg:pr-16 xl:pr-20">
          <img
            onClick={scrollToTop}
            src="/KOFFO.png"
            alt="Koffo - Back to top"
            className="w-[100px] md:w-[140px] lg:w-[160px] cursor-pointer transition-transform hover:scale-105 active:scale-95"
          />
          <p className="text-[14px] md:text-[15px] text-[#000000] font-light mb-6 mt-5 leading-relaxed">
            We believe shopping should be simple, enjoyable, and reliable. Our
            mission is to bring a wide range of products—from everyday
            essentials to premium collections—right to your fingertips. With a
            focus on affordability, authenticity, and convenience, we work
            continuously to ensure you get the best value every time you shop
            with us.
          </p>

          <div className="flex gap-3">
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors"
            >
              <img src="/design-icons/instagram.svg" alt="Instagram" className="w-5 h-5" />
            </a>
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors"
            >
              <img src="/design-icons/facebook.svg" alt="Facebook" className="w-5 h-5" />
            </a>
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors"
            >
              <img src="/design-icons/youtube.svg" alt="YouTube" className="w-5 h-5" />
            </a>
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors"
            >
              <img src="/design-icons/whatsapp.svg" alt="WhatsApp" className="w-5 h-5" />
            </a>
            <a
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors"
            >
              <img src="/design-icons/x.svg" alt="X (Twitter)" className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Categories Column */}
        <div className="mt-8 lg:mt-0">
          <h3 className="font-normal font-serif text-[18px] md:text-[20px] mb-4 lg:mb-5">
            Categories
          </h3>
          <ul className="space-y-2.5 text-[14px] md:text-[15px]">
            <li>
              <a href="/products?category=Fruits" className="text-[#333] font-light hover:text-black transition-colors">
                Fruits
              </a>
            </li>
            <li>
              <a href="/products?category=Vegetables" className="text-[#333] font-light hover:text-black transition-colors">
                Vegetables
              </a>
            </li>
            <li>
              <a href="/products?category=Flour" className="text-[#333] font-light hover:text-black transition-colors">
                Flour
              </a>
            </li>
            <li>
              <a href="/products?category=Rice" className="text-[#333] font-light hover:text-black transition-colors">
                Rice
              </a>
            </li>
          </ul>
        </div>

        {/* Support Column */}
        <div className="mt-8 lg:mt-0">
          <h3 className="font-normal font-serif text-[18px] md:text-[20px] mb-4 lg:mb-5">
            Support
          </h3>
          <ul className="space-y-2.5 text-[14px] md:text-[15px]">
            <li>
              <a href="/Terms_Conditions.html" className="text-[#333] font-light hover:text-black transition-colors">
                Terms & Conditions
              </a>
            </li>
            <li>
              <a href="/CancellationPolicy.html" className="text-[#333] font-light hover:text-black transition-colors">
                Cancellation Policy
              </a>
            </li>
            <li>
              <a href="/Return_RefundPolicy.html" className="text-[#333] font-light hover:text-black transition-colors">
                Return & Refund Policy
              </a>
            </li>
            <li>
              <a href="/Shipping_DeliveryPolicy.html" className="text-[#333] font-light hover:text-black transition-colors">
                Shipping & Delivery Policy
              </a>
            </li>
            <li>
              <a href="/PrivacyPolicy.html" className="text-[#333] font-light hover:text-black transition-colors">
                Privacy Policy
              </a>
            </li>
          </ul>
        </div>

        {/* Contacts Column */}
        <div className="mt-8 lg:mt-0">
          <h3 className="font-normal font-serif text-[18px] md:text-[20px] mb-4 lg:mb-5">
            Contacts
          </h3>
          <ul className="space-y-2.5 text-[14px] md:text-[15px]">
            <li>
              <a href="/Aboutus.html" className="text-[#333] font-light hover:text-black transition-colors">
                About Us
              </a>
            </li>
            <li className="flex flex-col">
              <span className="text-[#333] font-light leading-relaxed">
                398A, Ground Floor, Kattayanvilai, MS Road, Parvathipuram,
                Nagercoil-629003, Tamil Nadu
              </span>
            </li>
            <li>
              <a
                href="mailto:koffo2025@gmail.com"
                className="text-[#333] font-light hover:text-black transition-colors"
              >
                koffo2025@gmail.com
              </a>
            </li>
            <li>
              <a
                href="tel:+918610242648"
                className="text-[#333] font-light hover:text-black transition-colors"
              >
                +91 8610242648
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Optional: small copyright line */}
      {/* <div className="mt-10 lg:mt-16 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} Koffo. All rights reserved.
      </div> */}
    </footer>
  );
}