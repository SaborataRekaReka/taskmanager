import { Router } from "express";
import {
  getUserByPublicId,
  getUserByPrivateId,
  getCurrentUser,
  checkOrCreateUser,
} from "../controllers/usersController.js"; // ✅ Нужно явно указать .js

import authMiddleware from "../middleware/authMiddleware.js"; // ✅ Нужно явно указать .js

const router = Router();

// POST /users - Проверить существующего пользователя или создать нового
router.post("/", checkOrCreateUser);

// GET /users/me - Получение данных текущего пользователя
router.get("/me", authMiddleware, getCurrentUser);

// GET /users/by-public/:publicId - Получение privateId по publicId
router.get("/by-public/:publicId", getUserByPublicId);

// GET /users/by-private/:privateId - Получение publicId по privateId
router.get("/by-private/:privateId", getUserByPrivateId);

export default router;
