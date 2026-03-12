import { Router } from "express";
import {
    getAllLists,
    createList,
    updateList,
    deleteList,
    updateListsOrder,
    generateShareLink, // Импортируем новую функцию
    updateShareSettings, // Импортируем новую функцию
    importPublicList     // Новый импорт функции импорта публичного списка
} from "../controllers/listsController.js";

const router = Router();

// GET /lists?privateId=xxx
router.get("/", getAllLists);

// POST /lists
router.post("/", createList);

// PATCH /lists/:id
router.patch("/:id", updateList);

// DELETE /lists/:id
router.delete("/:id", deleteList);

// POST /lists/updateOrder
router.post("/updateOrder", updateListsOrder);

// POST /lists/:id/share  // Новый маршрут для генерации shareLink
router.post("/:id/share", generateShareLink);

// PATCH /lists/:id/share-settings // Новый маршрут для updateShareSettings
router.patch("/:id/share-settings", updateShareSettings);

// Новый маршрут для импорта публичного списка
router.post("/import", importPublicList);

export default router;
