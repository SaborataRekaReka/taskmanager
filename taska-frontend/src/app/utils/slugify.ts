/**
 * Преобразует строку в URL-friendly slug
 * Заменяет пробелы и специальные символы на дефисы
 * Приводит к нижнему регистру
 */
export const slugify = (title: string): string => {
  if (!title) return '';
  
  return title.toLowerCase()
              .trim()
              .replace(/[\s\W-]+/g, '-') // заменяем пробелы и спецсимволы на дефис
              .replace(/^-+|-+$/g, '');  // удаляем дефисы в начале и конце строки
};
