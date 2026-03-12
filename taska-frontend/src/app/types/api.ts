import { List } from './List';

export interface APIError {
  error: string;
  status: number;
  message?: string;
  data?: unknown;
}

export interface APIResponse<T> {
  data?: T;
  message?: string;
  error?: APIError;
}

export type FetchError = {
  message: string;
  status: number;
  data?: unknown;
}

export interface ImportListResponse {
  message: string;
  list: List;
}

export interface ImportError {
  error: string;
  status: number;
}
