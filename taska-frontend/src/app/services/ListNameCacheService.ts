/**
 * Permanent storage service for list names that persists between navigations and page reloads
 */
export class ListNameCacheService {
  private static readonly STORAGE_KEY = 'taska_list_names_cache';

  /**
   * Get the entire cache from localStorage
   */
  static getCache(): Record<string, string> {
    if (typeof window === 'undefined') return {};
    
    try {
      const cache = localStorage.getItem(this.STORAGE_KEY);
      return cache ? JSON.parse(cache) : {};
    } catch (e) {
      console.error('Error reading list names cache from localStorage:', e);
      return {};
    }
  }

  /**
   * Get a specific list name by ID
   */
  static getListName(listId: string | number): string | null {
    const cache = this.getCache();
    return cache[String(listId)] || null;
  }

  /**
   * Set a list name in the cache
   */
  static setListName(listId: string | number, name: string): void {
    if (typeof window === 'undefined' || !name) return;
    
    try {
      const cache = this.getCache();
      cache[String(listId)] = name;
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cache));
    } catch (e) {
      console.error('Error storing list name in cache:', e);
    }
  }

  /**
   * Update multiple list names at once
   */
  static updateCache(newEntries: Record<string, string>): void {
    if (typeof window === 'undefined') return;
    
    try {
      const cache = this.getCache();
      const updatedCache = { ...cache, ...newEntries };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedCache));
    } catch (e) {
      console.error('Error updating list names cache:', e);
    }
  }
}
