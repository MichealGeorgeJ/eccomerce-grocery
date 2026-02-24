const Loader = () => {
  const circleCommonClasses = "h-3 w-3 bg-blue-500 rounded-full";

  return (
    <div className="flex space-x-2 justify-center items-center">
      <div className={`${circleCommonClasses} animate-bounce`} />
      <div className={`${circleCommonClasses} animate-bounce delay-150`} />
      <div className={`${circleCommonClasses} animate-bounce delay-300`} />
    </div>
  );
};

export default Loader;
