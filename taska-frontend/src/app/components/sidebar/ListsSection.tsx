import React, { useCallback, memo, useMemo, useState } from 'react';
import Image from 'next/image';
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { SortableListItem } from './list-item/SortableListItem';
import { List as ListType } from '../../types/List';
import { useFilterContext } from "../../components/Filter";
import { usePathname } from "next/navigation";
import { slugify } from "../../../utils/slugify";

interface ListsSectionProps {
  collapsed: boolean;
  lists: ListType[];
  openTrashId: number | null;
  editingListId: number | null;
  isDraggingLists: boolean;
  privateId: string;
  handleCreateList: () => Promise<ListType | undefined>; // Изменяем тип функции
  toggleTrash: (id: number) => void;
  handleDelete: (id: number) => void;
  handleClickList: (id: number) => void;
  handleUpdateList: (id: number, newTitle: string, icon?: string) => void;
  handleListShareSettingsUpdated: (updatedList: ListType) => void;
  onListSelect?: (id: string | null) => void;
  selectedListId: string | null;
  forceUpdateKey?: number; // Добавляем новый проп для принудительного обновления
  isListTemporary?: (id: number) => boolean; // Новый проп для проверки временных списков
  handleCancelListCreation?: (id: number) => void; // Новый проп для отмены создания
  onRequestEdit?: (id: number) => void; // Добавляем проп обратно
}

const ListsSection = memo(function ListsSection({
  collapsed,
  lists,
  openTrashId,
  editingListId,
  isDraggingLists,
  privateId,
  handleCreateList,
  toggleTrash,
  handleDelete,
  handleClickList,
  handleUpdateList,
  handleListShareSettingsUpdated,
  onListSelect,
  selectedListId,
  forceUpdateKey, // Добавляем новый проп для принудительного обновления
  isListTemporary,
  handleCancelListCreation,
  onRequestEdit, // Добавляем параметр обратно
}: ListsSectionProps) {
  const { setFilter } = useFilterContext();
  const pathname = usePathname();

  const handleListClick = useCallback((listId: number) => {
    setFilter("BY_LIST"); // Сбрасываем фильтр для списка
    handleClickList(listId);
  }, [handleClickList, setFilter]);

  // В начале компонента
  const componentId = React.useRef(`lists-section-${Math.random().toString(36).substr(2, 9)}`).current;

  // Отслеживание монтирования и размонтирования
  React.useEffect(() => {
    console.log(`🟢 [${componentId}] LISTS SECTION MOUNTED`, {
      listsCount: lists.length,
      lists: lists.map(l => ({ id: l.id, order: l.order }))
    });
    
    return () => {
      console.log(`🔴 [${componentId}] LISTS SECTION UNMOUNTED`);
    };
  }, []);

  // Отслеживание изменений в списке
  React.useEffect(() => {
    console.log(`📝 [${componentId}] LISTS CHANGED IN SECTION`, { 
      listsCount: lists.length,
      listsData: lists.map(l => ({ id: l.id, title: l.title, order: l.order }))
    });
  }, [lists]);

  // Важный шаг: добавляем явную сортировку списков перед отрисовкой
  const sortedListItems = useMemo(() => {
    // Глубокое клонирование массива списков для избежания мутаций
    const sortedLists = JSON.parse(JSON.stringify(lists));
    
    // Сортируем явно по order - от наименьшего к наибольшему
    // Это гарантирует, что списки с меньшим order будут вверху
    sortedLists.sort((a: ListType, b: ListType) => {
      // Обеспечиваем корректную работу даже при undefinedvalue
      const orderA = typeof a.order === 'number' ? a.order : 0;
      const orderB = typeof b.order === 'number' ? b.order : 0;
      return orderA - orderB; // Меньшее значение = выше в списке
    });
    
    // Логирование для отладки (можно удалить в продакшене)
    console.log("Sorted lists by order:", 
      sortedLists.map((l: ListType) => ({ id: l.id, title: l.title, order: l.order }))
    );
    
    return sortedLists;
  }, [lists, componentId]);
  
  // Создаем список ID для SortableContext
  const sortableIds = useMemo(() => {
    return sortedListItems.map((list: ListType) => list.id);
  }, [sortedListItems]);

  // В компоненте убираем использование forceUpdateKey
  const sortableContextKey = useMemo(() => undefined, []); // Удаляем принудительное пересоздание

  // Получаем slug из URL
  const currentUrlSlug = useMemo(() => {
    if (!pathname || !pathname.startsWith('/lists/')) return null;
    return pathname.split('/lists/')[1];
  }, [pathname]);

  // Создаем функцию для проверки выделенного списка по URL
  const isListSelectedByUrl = useCallback((list: ListType) => {
    if (!currentUrlSlug) return false;
    const listSlug = slugify(list.title);
    return currentUrlSlug === listSlug;
  }, [currentUrlSlug]);

  // Добавим состояние для хранения ID списка, который нужно редактировать
  const [newlyCreatedListId, setNewlyCreatedListId] = useState<number | null>(null);

  // Обновим функцию handleCreateList
  const handleCreateListAndEdit = useCallback(async () => {
    const newList = await handleCreateList();
    // Проверяем, что result существует и имеет свойство id
    if (newList && 'id' in newList) {
      setNewlyCreatedListId(newList.id);
    }
  }, [handleCreateList]);

  // Функция для обработки запроса на редактирование
  const handleRequestEdit = useCallback((listId: number) => {
    if (onRequestEdit) {
      onRequestEdit(listId);
    }
  }, [onRequestEdit]);

  return (
    <div>
      <div className={`h-4 mb-0 flex items-center ${collapsed ? 'justify-center' : 'justify-between pl-4'}`}>
        {!collapsed && (
          <>
            <span className="text-xs text-gray-400 font-light">
              Lists
            </span>
            <button
              onClick={handleCreateListAndEdit}
              className="
                w-6 h-6 min-w-[24px] min-h-[24px]
                flex items-center justify-center
                rounded-full 
                hover:bg-gray-200
                transition-all duration-300
              "
            >
              <Image 
                src="/plus_grey.svg" 
                alt="Add new list" 
                width={12} 
                height={12} 
                className="w-3 h-3" 
              />
            </button>
          </>
        )}
      </div>

      <div className={`flex flex-col ${collapsed ? 'items-center' : ''}`}>
        <SortableContext 
          items={sortableIds} 
          strategy={verticalListSortingStrategy}
        >
          {sortedListItems.map((list: ListType) => (
            <SortableListItem
              key={list.id} // Используем только ID без order для стабильности
              list={list}
              toggleTrash={toggleTrash}
              openTrashId={openTrashId}
              onDelete={handleDelete}
              onClickList={handleListClick}
              isEditing={editingListId === list.id || newlyCreatedListId === list.id}
              onUpdateList={handleUpdateList}
              collapsed={collapsed}
              privateId={privateId}
              onListUpdated={handleListShareSettingsUpdated}
              isDraggingLists={isDraggingLists}
              isSelected={
                list.id.toString() === selectedListId || 
                isListSelectedByUrl(list)
              }
              isNewlyCreated={newlyCreatedListId === list.id} // Добавим новый проп
              isTemporary={isListTemporary && isListTemporary(list.id)} // Проверяем, является ли список временным
              onCancelCreation={handleCancelListCreation} // Передаем функцию отмены создания
              onRequestEdit={handleRequestEdit} // Добавляем проп обратно
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
});

// Изменяем функцию сравнения, чтобы компонент обновлялся при изменении списков
function areListsEqual(prevProps: ListsSectionProps, nextProps: ListsSectionProps) {
  // Всегда возвращаем false для отладки - компонент будет обновляться при каждом рендере
  return false;
  
  // Код ниже пока закомментируем
  /*
  if (prevProps.openTrashId !== nextProps.openTrashId) return false;
  if (prevProps.editingListId !== nextProps.editingListId) return false;
  if (prevProps.collapsed !== nextProps.collapsed) return false;
  if (prevProps.isDraggingLists !== nextProps.isDraggingLists) return false;
  if (prevProps.selectedListId !== nextProps.selectedListId) return false;
  if (prevProps.lists.length !== nextProps.lists.length) return false;
  
  // Проверяем изменения в порядке списков
  for (let i = 0; i < prevProps.lists.length; i++) {
    if (prevProps.lists[i].id !== nextProps.lists[i].id) return false;
    if (prevProps.lists[i].order !== nextProps.lists[i].order) return false;
  }
  
  return true;
  */
}

// Используем React.memo с собственной функцией проверки
export default React.memo(ListsSection, (prev, next) => {
  // Сравниваем только те пропсы, которые влияют на отображение
  // Игнорируем openTrashId и isHovered, так как они меняются при наведении мыши
  if (prev.editingListId !== next.editingListId) return false;
  if (prev.collapsed !== next.collapsed) return false;
  if (prev.isDraggingLists !== next.isDraggingLists) return false;
  if (prev.selectedListId !== next.selectedListId) return false;
  
  // Сравниваем списки и их порядок
  if (prev.lists.length !== next.lists.length) return false;
  
  // Быстрая проверка на изменение ID или порядка элементов
  const prevIds = prev.lists.map(l => `${l.id}-${l.order}`).join(',');
  const nextIds = next.lists.map(l => `${l.id}-${l.order}`).join(',');
  if (prevIds !== nextIds) return false;
  
  // Если дошли до этой точки, считаем пропсы равными
  return true;
});
