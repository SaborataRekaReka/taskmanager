/**
 * Интерфейс пользователя.
 * Описывает структуру данных пользователя, получаемых с сервера.
 */
export interface User {
    id: number;
    privateId: string;
    publicId: string;
    email?: string;
    passwordHash?: string;
    oauthProvider?: string;
    oauthId?: string;
    avatar?: string;
    token?: string;
    createdAt: Date;
    updatedAt: Date;
  }
  