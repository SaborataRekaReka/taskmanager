import React, { useState, useCallback, useEffect, useMemo } from "react";
import Image from 'next/image';
import useUser from "../../services/hooks/useUser";
import useLists from "../../services/hooks/useLists";
import {
    DndContext,
    PointerSensor,
    useSensor,
    useSensors,
    closestCenter,
    DragEndEvent,
    DragStartEvent
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
    arrayMove,
    SortableContext,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { SortableListItem } from "./list-item/SortableListItem";
import { List as ListType } from "../../types/List";
import { updateListsOrder } from "../../services/listService";
import NavItem from '../NavItem';
import UserProfile from './UserProfile';
import SidebarHeader from './SidebarHeader';
import OverviewSection from './OverviewSection';
import ListsSection from './ListsSection';
import SidebarFooter from './SidebarFooter';
import { useRouter } from 'next/navigation';
import { useSidebarState } from '../../hooks/useSidebarState';
import { useSidebar } from '../../contexts/SidebarContext';
import TasksSection from "./TasksSection";
import { useFilterContext } from "../Filter";

interface SidebarProps {
  sharedList?: ListType;
  onListUpdated?: (list: ListType) => void;
  onListSelect: (listId: number) => void; // Изменяем с опционального на обязательный
  selectedListId: string | null; // Добавляем обязательный проп
  onDashboardSelect: () => void; // добавляем новый проп
  selectedSection: 'dashboard' | 'myday' | 'lists' | null; // добавляем проп для текущего раздела
  lists?: ListType[]; // Add this as optional, but we won't actually use it
}

export default function Sidebar({ 
  sharedList, 
  onListUpdated,
  onListSelect,
  selectedListId,
  onDashboardSelect,
  selectedSection,
  // lists is received but not used!
}: SidebarProps) {
    const { user } = useUser();
    const privateId = user?.privateId || "";
    const router = useRouter();
    const { currentFilter } = useFilterContext();

    const {
        lists,
        loading,
        error,
        handleAddList,
        handleDeleteList,
        handleUpdateList,
        handleReorderLists,
        // Новые методы
        createTempList,
        saveTempListToDB,
        deleteTempList,
        isListTemporary,
        setLists
    } = useLists(privateId);

    // Объединяем sharedList с уже загруженными списками, если он ещё не добавлен
    const combinedLists = sharedList && !lists.some(list => list.id === sharedList.id)
      ? [...lists, sharedList]
      : lists;

    const [openTrashId, setOpenTrashId] = useState<number | null>(null);
    const [editingListId, setEditingListId] = useState<number | null>(null);
    const { collapsed, toggleCollapsed } = useSidebar();
    const [draggedLists, setDraggedLists] = useState<ListType[]>([]);
    const [isDraggingLists, setIsDraggingLists] = useState(false);
    const [updateCounter, setUpdateCounter] = useState(0);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
    );

    const handleDragStart = (event: DragStartEvent) => {
        setDraggedLists(combinedLists); // Remember original order
        setIsDraggingLists(true);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        
        if (!over || active.id === over.id) {
            setIsDraggingLists(false);
            return;
        }
        
        const oldIndex = combinedLists.findIndex((l) => l.id === active.id);
        const newIndex = combinedLists.findIndex((l) => l.id === over.id);
        
        if (oldIndex === -1 || newIndex === -1) {
            setIsDraggingLists(false);
            return;
        }
      
        // КЛЮЧЕВОЕ ИЗМЕНЕНИЕ: используем оптимистичный подход
        // 1. Создаем новый массив в правильном порядке
        const newArrangedLists = arrayMove([...combinedLists], oldIndex, newIndex);
        
        // 2. Обновляем order в соответствии с новым порядком
        const updatedLists = newArrangedLists.map((list, index) => ({
          ...list,
          order: index
        }));
        
        // 3. Сразу обновляем UI - это отражает то, что пользователь только что сделал
        setLists(updatedLists);
        
        // 4. Создаем payload для API без влияния на UI
        const apiPayload = updatedLists.map(l => ({ id: l.id, order: l.order }));
        
        // 5. В фоне отправляем обновление на сервер с добавлением privateId
        updateListsOrder(apiPayload, privateId)
          .then(() => {
            // Тихо синхронизируем с сервером в случае успеха
            console.log('✅ Server updated list order');
          })
          .catch((err) => {
            console.error('❌ Failed to update list order on server', err);
            // В случае ошибки можно показать уведомление, но UI не менять
            // так как пользователь уже видит желаемый результат
          });
        
        setIsDraggingLists(false);
    };

    const toggleTrash = (listId: number) => {
        setOpenTrashId(listId);
    };

    const handleDelete = (listId: number) => {
        handleDeleteList(listId);
    };

    // Изменяем функцию создания списка для использования временных списков
    const handleCreateList = useCallback(async () => {
        // Создаем временный список вместо реального
        const tempList = createTempList();
        if (tempList) {
            // Устанавливаем режим редактирования для нового списка
            setEditingListId(tempList.id);
        }
        return tempList;
    }, [createTempList]);

    const handleClickList = (id: number) => {
        if (!editingListId) {
            console.log("Sidebar handleClickList:", id);
            onListSelect(id);
        }
    };

    // Обновляем функцию обработки сохранения названия списка
    const updateListTitle = useCallback(async (id: number, newTitle: string, icon?: string) => {
        try {
            let updatedList;
            
            // Проверяем, является ли список временным
            if (isListTemporary(id)) {
                // Если список временный и пользователь завершил редактирование,
                // сохраняем его в БД с введенным названием
                updatedList = await saveTempListToDB(id, newTitle || "New List");
            } else {
                // Обычное обновление существующего списка
                const updateData: { title: string; icon?: string } = { title: newTitle };
                if (icon !== undefined) {
                    updateData.icon = icon;
                }
                updatedList = await handleUpdateList(id, updateData);
            }
            
            // Вызываем callback для обновления родительского состояния
            if (onListUpdated && updatedList) {
                onListUpdated(updatedList);
            }
            
            setEditingListId(null);
        } catch (error) {
            console.error('Failed to update list:', error);
        }
    }, [isListTemporary, saveTempListToDB, handleUpdateList, onListUpdated]);

    // Новая функция для отмены создания списка
    const cancelListCreation = useCallback((id: number) => {
        if (isListTemporary(id)) {
            deleteTempList(id);
            setEditingListId(null);
        }
    }, [isListTemporary, deleteTempList]);

    const sortedLists = useMemo(() => {
        return [...combinedLists].sort((a, b) => {
          const orderA = a.order ?? 0;
          const orderB = b.order ?? 0;
          return orderA - orderB;
        });
    }, [combinedLists]);

    const handleListShareSettingsUpdated = useCallback((updatedList: ListType) => {
        setLists((prevLists) => prevLists.map(list =>
            list.id === updatedList.id ? updatedList : list
        ));
    }, [setLists]);

    const handleDashboardSelect = useCallback(() => {
        router.push('/dashboard');
    }, [router]);

    const handleMyDaySelect = useCallback(() => {
        // Здесь можно добавить логику для My Day
        console.log('My Day selected');
    }, []);

    // Добавляем эффект для сброса selectedListId при переключении в режим категорий
    useEffect(() => {
        if (currentFilter === "IMPORTANT" || currentFilter === "SCHEDULED" || currentFilter === "COMPLETED") {
            // Используем функцию onListSelect вместо несуществующего setSelectedListId
            // Передаем -1 или null, что должно сигнализировать об отмене выбора списка
            if (selectedListId) {
                // Вызываем onListSelect с отрицательным значением, чтобы сбросить выделение
                // без перехода на какой-либо список
                onListSelect(-1);
            }
        }
    }, [currentFilter, selectedListId, onListSelect]);

    // Добавляем функцию для обработки запроса на редактирование списка
    const handleRequestEdit = useCallback((listId: number) => {
      setEditingListId(listId);
    }, []);

    return (
        <aside className={`
            bg-white m-4 ml-6 rounded-2xl shadow-lg 
            flex flex-col justify-between 
            h-[calc(100vh-32px)]
            ${collapsed ? 'w-20' : 'w-64'}
            transition-all duration-300
        `}>
            <div className="flex flex-col flex-1">
                <SidebarHeader 
                    collapsed={collapsed}
                    toggleCollapse={toggleCollapsed}
                />

                <div className="flex-1 px-4">
                    <div className="space-y-8">
                        <OverviewSection 
                            collapsed={collapsed}
                            onDashboardSelect={handleDashboardSelect}
                            onMyDaySelect={handleMyDaySelect}
                            selectedSection={selectedSection}
                        />
                        
                        <DndContext 
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                            modifiers={[restrictToVerticalAxis]}
                        >
                            <ListsSection 
                                collapsed={collapsed}
                                lists={sortedLists}
                                openTrashId={openTrashId}
                                editingListId={editingListId}
                                isDraggingLists={isDraggingLists}
                                privateId={privateId}
                                handleCreateList={handleCreateList}
                                toggleTrash={toggleTrash}
                                handleDelete={handleDelete}
                                handleClickList={handleClickList} // Здесь передается правильная функция
                                handleUpdateList={updateListTitle}
                                handleCancelListCreation={cancelListCreation} // Новый проп
                                isListTemporary={isListTemporary} // Новый проп
                                handleListShareSettingsUpdated={handleListShareSettingsUpdated}
                                selectedListId={currentFilter === "IMPORTANT" || 
                                                currentFilter === "SCHEDULED" || 
                                                currentFilter === "COMPLETED" 
                                                ? null : selectedListId} // Добавляем пропс
                                forceUpdateKey={undefined} // Убираем принудительное обновление
                                onRequestEdit={handleRequestEdit} // Добавляем проп обратно
                            />
                        </DndContext>

                        <TasksSection collapsed={collapsed} />
                    </div>
                </div>
            </div>

            <SidebarFooter 
                collapsed={collapsed}
                email={user?.email || 'user@example.com'}
            />
        </aside>
    );
}
