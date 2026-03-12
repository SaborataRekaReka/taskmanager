const TasksSkeleton = () => {
  // Тень уменьшена в 2 раза по сравнению с shadow-sm
  const reducedShadowStyle = {
    boxShadow: '0 0.5px 1px 0 rgba(0, 0, 0, 0.025)'
  };

  return (
    <div className="px-6 pt-4 flex-1 flex flex-col animate-pulse">
      {/* Input task skeleton с уменьшенной тенью */}
      <div 
        className="w-full h-16 bg-white rounded-xl mb-4 border border-gray-100" 
        style={reducedShadowStyle}
      />

      {/* Filters skeleton - теперь с серым фоном */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="h-4 w-4 bg-gray-100 rounded-full mr-2" />
          <div className="h-4 w-24 bg-gray-100 rounded" />
        </div>
        <div className="h-4 w-16 bg-gray-100 rounded" />
      </div>

      {/* Tasks list skeleton с уменьшенной тенью - более детализированные и высокие */}
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div 
            key={i} 
            className="w-full bg-white rounded-xl border border-gray-100 p-5 min-h-[85px]"
            style={reducedShadowStyle}
          >
            {/* Верхняя часть задачи с чекбоксом и заголовком */}
            <div className="flex items-start">
              {/* Чекбокс */}
              <div className="w-5 h-5 bg-gray-100 rounded-full mr-3 mt-0.5" />
              
              {/* Текст заголовка */}
              <div className="flex-1">
                {/* Заголовок */}
                <div className="h-4 bg-gray-100 rounded w-3/4" />
                
                {/* Детали задачи - увеличенный отступ сверху */}
                <div className="mt-5 flex flex-wrap gap-2">
                  {/* Дедлайн */}
                  <div className="h-3 bg-gray-100 rounded w-16" />
                  
                  {/* Список */}
                  <div className="h-3 bg-gray-100 rounded w-20" />
                  
                  {/* Приоритет */}
                  <div className="h-3 bg-gray-100 rounded w-12" />
                </div>
              </div>
              
              {/* Кнопка меню справа */}
              <div className="w-6 h-6 bg-gray-100 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TasksSkeleton;