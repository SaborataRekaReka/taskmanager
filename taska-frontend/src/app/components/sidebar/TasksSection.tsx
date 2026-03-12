import React, { useEffect } from "react";
import NavItem from "../NavItem";
import { useFilterContext } from "../Filter";
import { useListContext } from "../../contexts/ListContext";
import { useRouter, usePathname } from "next/navigation";

interface TasksSectionProps {
  collapsed: boolean;
}

export default function TasksSection({ collapsed }: TasksSectionProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentFilter, setFilter } = useFilterContext();
  const { setCurrentListId, currentListId } = useListContext();

  // Проверяем текущий путь и устанавливаем соответствующее выделение
  useEffect(() => {
    if (pathname && pathname.startsWith('/tasks/')) {
      const section = pathname.split('/').pop();
      
      if (section === 'important') {
        setFilter("IMPORTANT");
        setCurrentListId(null); // Сбрасываем выделение списка
      } else if (section === 'scheduled') {
        setFilter("SCHEDULED");
        setCurrentListId(null);
      } else if (section === 'completed') {
        setFilter("COMPLETED");
        setCurrentListId(null);
      } else if (section === 'all') {
        setFilter("ALL_TASKS");
        setCurrentListId(null);
      }
    }
  }, [pathname, setFilter, setCurrentListId]);

  // Проверяем, активен ли конкретный раздел
  const isActive = (section: string) => {
    // Проверяем конкретно маршрут /tasks/important и т.д.
    return pathname === `/tasks/${section}`;
  };

  return (
    <div>
      <div className={`h-4 mb-0 flex items-center ${collapsed ? "justify-center" : "justify-between pl-4"}`}>
        {!collapsed && (
          <span className="text-xs text-gray-400 font-light">
            Tasks
          </span>
        )}
      </div>
      <div className={`flex flex-col ${collapsed ? "items-center" : ""}`}>
        <NavItem
          title="All Tasks"
          icon="alltasks"
          collapsed={collapsed}
          isSelected={isActive('all')}
          onClick={() => {
            setCurrentListId(null);
            router.push("/tasks/all");
          }}
        />
        <NavItem
          title="Important"
          icon="important"
          collapsed={collapsed}
          isSelected={isActive('important')}
          onClick={() => {
            // Важно! Обнуляем ID списка, чтобы снять с него выделение
            setCurrentListId(null);
            router.push("/tasks/important");
          }}
        />
        <NavItem
          title="Scheduled"
          icon="Scheduled"
          collapsed={collapsed}
          isSelected={isActive('scheduled')}
          onClick={() => {
            setCurrentListId(null);
            router.push("/tasks/scheduled");
          }}
        />
        <NavItem
          title="Completed"
          icon="Completed"
          collapsed={collapsed}
          isSelected={isActive('completed')}
          onClick={() => {
            setCurrentListId(null);
            router.push("/tasks/completed");
          }}
        />
      </div>
    </div>
  );
}
