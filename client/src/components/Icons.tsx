export default function Icons() {

    const icons = [
        {
            path:"Icon.png",
            content: "15 days easy return",
    line1: "15 DAYS EASY",
    line2: "RETURN"
            
        },
        {
            path:"Icon.png",
            content: "cash on delivery",
                line1: "CASH ON",
    line2: "DELIVERY"
            
        },
                {
            path:"Icon.png",
            content: "free shipping",
                line1: "FREE SHIPPING",
    line2: "ABOVE ₹2,000"
            
        },  
         {
            path:"Icon.png",
            content: "free shipping",
                line1: "FREE SHIPPING",
    line2: "ABOVE ₹2,000"
            
        }
    ]
  return (
    <section className="lg:mt-10 mt-3 p-2 sm:p-0 w-[80%] mx-auto">
        <ul className="flex justify-between items-center overflow-auto scrollbar-hidden w-full gap-5 sm:gap-10  ">
            {
                icons.map((icon, index) => (
                    <li className="text-[12px] lg:text-[18px] font-medium font-sans flex items-center gap-3 lg:gap-4" key={index}>
                        <img src={icon.path} alt="" className="w-[20px] h-[20px] sm:w-[32px] sm:h-[32px] lg:w-[50px] lg:h-[50px] flex-shrink-0" />
                        <div >
                            <p className="whitespace-nowrap">        {icon.line1}
                                        <br />
                                       <span  class="text-[#b8b8b8]">{icon.content}</span>    </p>
                        </div>
                        
                    </li>
                ))
            }
        </ul>
    </section>
  )
}
