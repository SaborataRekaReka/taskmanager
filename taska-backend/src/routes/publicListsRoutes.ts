// routes/publicListsRoutes.ts
import { Router } from "express";
import { getPublicList, updatePublicList } from "../controllers/publicListsController.js";

const router = Router();

// GET /public-lists/:shareableLink
router.get("/:shareableLink", getPublicList);
router.patch("/:shareableLink", updatePublicList);  // Добавляем PATCH эндпоинт

export default router;
