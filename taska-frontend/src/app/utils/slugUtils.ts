/**
 * Utility functions for handling list slugs with support for Cyrillic characters
 */

/**
 * Generates a URL-safe slug from a string
 * Preserves Cyrillic characters while ensuring the slug is URL-safe
 * 
 * @param text The string to generate a slug from
 * @returns A URL-safe slug
 */
export function generateSlug(text: string): string {
  if (!text) return '';
  
  // Replace spaces and special characters with hyphens
  let slug = text
    .toString()
    .trim()
    .replace(/[\s_]+/g, '-')       // Replace spaces and underscores with hyphens
    .replace(/[^\wа-яА-ЯёЁ-]/g, '') // Keep Cyrillic characters and alphanumerics
    .replace(/--+/g, '-')          // Replace multiple hyphens with a single hyphen
    .toLowerCase();
    
  // URL-encode the slug to handle Cyrillic characters in URLs
  return encodeURIComponent(slug);
}

/**
 * Decodes a slug, handling both encoded and non-encoded values
 * 
 * @param slug The slug to decode
 * @returns The decoded slug
 */
export function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch (e) {
    return slug;
  }
}

/**
 * Normalizes a slug for comparison
 * 
 * @param slug The slug to normalize
 * @returns The normalized slug
 */
export function normalizeSlug(slug: string): string {
  return decodeSlug(slug).toLowerCase().trim();
}
