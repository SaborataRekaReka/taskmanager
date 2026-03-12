import axios from "axios";
import { List } from '../types/List';

// Базовый клиент для запросов
const BASE_URL = "http://localhost:3001";
const apiClient = axios.create({
  baseURL: BASE_URL,
});

// Создаем тип для тела запроса
interface CreateListRequest {
  privateId: string;
  title?: string;
  order?: number; // Добавляем order в тип
}

/**
 * Получить все списки пользователя
 */
export async function getLists(privateId: string): Promise<List[]> {
  const response = await apiClient.get("/lists", {
    params: { privateId },
  });
  return response.data;
}

/**
 * Создать новый список (при желании можно передавать title и order)
 * privateId — обязательно, чтобы связать список с пользователем
 */
export async function createList(privateId: string, title?: string, order?: number): Promise<List> {
  const body: CreateListRequest = { 
    privateId,
    order: order ?? 0, // Добавляем order в запрос
  };
  
  if (title?.trim()) {
    body.title = title.trim();
  }
  
  const response = await apiClient.post("/lists", body);
  return response.data;
}

/**
 * Обновить часть полей списка (title, order, icon)
 */
export async function updateList(
  listId: number,
  privateId: string,
  data: Partial<{ title: string; order: number; icon?: string }>
): Promise<List> {
  // Проще отправить запрос на обновление напрямую
  const response = await apiClient.patch(`/lists/${listId}`, {
    privateId,
    ...data
  });
  return response.data;
}

/**
 * Удаление списка (если не isDefault)
 */
export async function deleteList(listId: number, privateId: string): Promise<void> {
  await apiClient.delete(`/lists/${listId}`, {
    params: { privateId },
  });
}

/**
 * Обновить порядок списков (DnD)
 * Принимаем массив объектов { id, order } и privateId пользователя
 */
export async function updateListsOrder(newOrder: Array<{ id: number; order: number }>, privateId: string): Promise<void> {
  await apiClient.post("/lists/updateOrder", {
    lists: newOrder,
    privateId,
  });
}

export type { List };  // Explicitly export the List type
