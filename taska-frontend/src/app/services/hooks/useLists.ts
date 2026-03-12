import { useState, useEffect, useCallback } from "react";
import {
  List,
  getLists,
  createList,
  updateList,
  deleteList,
  updateListsOrder,
} from "../listService";

/**
 * Хук для работы со списками (List), с «безмигающей» повторной загрузкой.
 */
export default function useLists(privateId: string, initialLists?: List[]) {
  // 1) Начальное состояние. Если переданы initialLists, используем их, иначе пустой массив
  const [lists, setLists] = useState<List[]>(initialLists || []);

  // 2) Если есть initialLists — значит, они уже подгружены, и мы не ждём загрузку
  // Иначе — loading изначально true
  const [loading, setLoading] = useState<boolean>(!initialLists);

  const [error, setError] = useState<string>("");

  // 3) Флаг, сигнализирующий, что мы уже хоть раз что-то загрузили
  //    Если initialLists уже есть, значит «данные были»; иначе false
  const [hasEverLoaded, setHasEverLoaded] = useState<boolean>(!!initialLists);

  // Состояния для «временных» списков
  const [tempLists, setTempLists] = useState<
    Map<number, Omit<List, "id"> & { tempId: number }>
  >(new Map());

  const [tempIdCounter, setTempIdCounter] = useState<number>(-1);

  /**
   * Основная загрузка списков. Если уже есть данные (hasEverLoaded === true),
   * то мы не затираем их на «пустые», и не показываем loading «на пустом экране» –
   * это позволяет избежать «мигания» при повторных заходах.
   */
  useEffect(() => {
    async function loadLists() {
      // Если нет privateId, нечего грузить
      if (!privateId) {
        setLoading(false);
        return;
      }

      // Если мы **ещё не загружали** списки ни разу (hasEverLoaded===false),
      // тогда ставим loading=true и массив списков будет пустым (или из initialLists).
      // Если же мы уже загружали ранее (hasEverLoaded===true), то не трогаем loading,
      // чтобы не было «мигания».
      if (!hasEverLoaded) {
        setLoading(true);
      }

      try {
        const data = await getLists(privateId);
        setLists(data);

        // Как только загрузка состоялась, ставим флаг «когда-то уже грузили»
        setHasEverLoaded(true);
      } catch (err) {
        console.error("Failed to load lists", err);
        setError("Failed to load lists");
      } finally {
        // Окончание загрузки — если это был «первый раз», снимаем loading
        if (!hasEverLoaded) {
          setLoading(false);
        }
      }
    }

    // Если initialLists не переданы, то грузим с бэка
    // (Если initialLists есть, мы считаем, что уже всё загружено)
    if (!initialLists) {
      loadLists();
    } else {
      // Если initialLists пришли как проп, помечаем, что мы «хотя бы раз» их видели
      setHasEverLoaded(true);
    }
  }, [privateId, initialLists, hasEverLoaded]);

  /**
   * Создать временный список (только на фронтенде, без записи в БД).
   */
  const createTempList = useCallback(() => {
    if (!privateId) return undefined;

    try {
      // Алгоритм для определения минимального order
      const minOrder =
        lists.length > 0
          ? Math.min(...lists.map((list) => list.order ?? 0))
          : 0;

      const newOrder = minOrder <= 0 ? minOrder - 100 : -1;

      const tempId = tempIdCounter;
      setTempIdCounter((prev) => prev - 1);

      const newTempList: Omit<List, "id"> & { tempId: number } = {
        tempId,
        title: "",
        order: newOrder,
        isDefault: false,
        userId: 0,
        tasks: [],
      };

      const displayList: List = {
        id: tempId,
        title: "",
        order: newOrder,
        isDefault: false,
        userId: 0,
        tasks: [],
      };

      setTempLists((prev) => {
        const newMap = new Map(prev);
        newMap.set(tempId, newTempList);
        return newMap;
      });

      setLists((prev) => [displayList, ...prev]);

      return displayList;
    } catch (err) {
      console.error("Failed to create temporary list", err);
      setError("Failed to create temporary list");
      return undefined;
    }
  }, [privateId, lists, tempIdCounter]);

  /**
   * Создать постоянный список на основе временного и сохранить в БД.
   */
  const saveTempListToDB = useCallback(
    async (tempId: number, title: string) => {
      if (!privateId) return undefined;
      try {
        const tempList = tempLists.get(tempId);
        if (!tempList) {
          console.error("Cannot find temporary list with ID:", tempId);
          return undefined;
        }

        const realList = await createList(privateId, title, tempList.order);

        setLists((prev) =>
          prev.map((list) => (list.id === tempId ? realList : list))
        );

        setTempLists((prev) => {
          const newMap = new Map(prev);
          newMap.delete(tempId);
          return newMap;
        });

        return realList;
      } catch (err) {
        console.error("Failed to save list to database:", err);
        setError("Failed to save list");
        return undefined;
      }
    },
    [privateId, tempLists]
  );

  /**
   * Удалить временный список (при отмене создания).
   */
  const deleteTempList = useCallback((tempId: number) => {
    setLists((prev) => prev.filter((list) => list.id !== tempId));

    setTempLists((prev) => {
      const newMap = new Map(prev);
      newMap.delete(tempId);
      return newMap;
    });
  }, []);

  /**
   * Проверить, является ли список временным.
   */
  const isListTemporary = useCallback(
    (id: number) => {
      return id < 0 && tempLists.has(id);
    },
    [tempLists]
  );

  /**
   * Создать новый список (постоянно в БД).
   */
  const handleAddList = useCallback(
    async (title?: string) => {
      if (!privateId) return undefined;
      try {
        const minOrder =
          lists.length > 0
            ? Math.min(...lists.map((list) => list.order ?? 0))
            : 0;

        const newOrder = minOrder <= 0 ? minOrder - 100 : -1;

        const newList = await createList(privateId, title || "", newOrder);
        setLists((prev) => [newList, ...prev]);
        return newList;
      } catch (err) {
        console.error("Failed to create list", err);
        setError("Failed to create list");
        return undefined;
      }
    },
    [privateId, lists]
  );

  /**
   * Удалить список.
   */
  const handleDeleteList = useCallback(
    async (listId: number) => {
      if (!privateId) return;
      try {
        await deleteList(listId, privateId);
        setLists((prev) => prev.filter((l) => l.id !== listId));
      } catch (err) {
        console.error("Failed to delete list", err);
        setError("Failed to delete list");
      }
    },
    [privateId]
  );

  /**
   * Обновить список.
   */
  const handleUpdateList = useCallback(
    async (
      listId: number,
      data: Partial<{ title: string; order: number; icon?: string }>
    ) => {
      if (!privateId) return;
      try {
        const updated = await updateList(listId, privateId, data);
        setLists((prev) => prev.map((l) => (l.id === listId ? updated : l)));
        return updated;
      } catch (err) {
        console.error("Failed to update list:", err);
        setError("Failed to update list");
        return undefined;
      }
    },
    [privateId]
  );

  /**
   * Обновить порядок списков.
   */
  const handleReorderLists = useCallback(
    async (updatedOrder: { id: number; order: number }[]) => {
      if (!privateId) return;
      try {
        await updateListsOrder(updatedOrder, privateId);

        setLists((prevLists) => {
          const orderMap = new Map(updatedOrder.map((item) => [item.id, item.order]));
          return [...prevLists].sort((a, b) => {
            const orderA = orderMap.get(a.id) ?? a.order;
            const orderB = orderMap.get(b.id) ?? b.order;
            return orderA - orderB;
          });
        });
      } catch (err) {
        console.error("Failed to reorder lists", err);
        setError("Failed to reorder lists");
      }
    },
    [privateId]
  );

  return {
    lists,
    loading,
    error,
    setLists,
    handleAddList,
    handleDeleteList,
    handleUpdateList,
    handleReorderLists,
    createTempList,
    saveTempListToDB,
    deleteTempList,
    isListTemporary,
  };
}
