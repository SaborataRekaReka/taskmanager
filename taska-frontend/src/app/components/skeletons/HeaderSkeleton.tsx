const HeaderSkeleton = () => {
  return (
    <div className="h-16 px-6 animate-pulse flex items-center justify-end">
      <div className="flex items-center space-x-4">
        <div className="h-8 w-8 bg-gray-200 rounded-full skeleton-shine" />
        <div className="h-8 w-32 bg-gray-200 rounded-lg skeleton-shine" />
        <div className="h-8 w-24 bg-gray-200 rounded-lg skeleton-shine" />
      </div>
    </div>
  );
};

export default HeaderSkeleton;