const SidebarSkeleton = () => {
  return (
    <aside className="bg-white m-4 ml-6 rounded-2xl shadow-lg w-20 h-[calc(100vh-32px)] p-6 animate-pulse flex flex-col">
      <div className="flex-1">
        {/* Logo and collapse button */}
        <div className="relative h-8 mb-8">
          <div className="h-4 w-4 bg-gray-200 rounded absolute left-1/2 -translate-x-1/2 skeleton-shine" />
        </div>

        {/* List header */}
        <div className="relative h-8 mb-4">
          <div className="h-3 w-3 bg-gray-200 rounded absolute left-1/2 -translate-x-1/2" />
        </div>

        {/* List items */}
        <div className="space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-4 w-4 bg-gray-200 rounded mx-auto" />
          ))}
        </div>
      </div>

      {/* Bottom menu */}
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-4 w-4 bg-gray-200 rounded mx-auto" />
        ))}
      </div>
    </aside>
  );
};

export default SidebarSkeleton;