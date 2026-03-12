import { Router } from "express";
import { login, register } from "../controllers/authController.js";

const router = Router();

// Маршрут для входа
router.post("/login", login);

// Маршрут для регистрации
router.post("/register", register);

export default router;
