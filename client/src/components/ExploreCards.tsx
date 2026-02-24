export default function ExploreCards() {
  const cards = [
    { path: "/xcv.png" },
    { path: "/xcvb.png" },
  ];

  return (
    <div className="w-[91.5%] mx-auto mt-3 lg:mt-20 grid grid-cols-1 sm:grid-cols-2 gap-6">
      {cards.map((card, index) => (
        <img
          key={index}
          src={card.path}
          className={`
            w-full rounded-lg object-cover
            ${index !== 0 ? 'hidden sm:block' : ''}
          `}
        />
      ))}
    </div>
  );
}
