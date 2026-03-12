import { Router } from "express";
import {
  getAllTasks,
  createTask,
  updateTask,
  deleteTask,
  updateTasksOrder,
  updateTaskList,
  updateTaskPriority,
  getSubtasks,
  updateTaskParent // Добавляем новый контроллер
} from "../controllers/tasksController.js";

const router = Router();

router.get("/", getAllTasks);       // GET /tasks?privateId=...
router.post("/", createTask);      // POST /tasks
router.patch("/:id", updateTask);    // PATCH /tasks/:id
router.delete("/:id", deleteTask);  // DELETE /tasks/:id
router.post("/updateOrder", updateTasksOrder); // POST /tasks/updateOrder
router.patch("/:id/list", updateTaskList); // PATCH /tasks/:id/list
router.patch("/:id/priority", updateTaskPriority); // PATCH /tasks/:id/priority

// Новые маршруты для подзадач
router.get("/:id/subtasks", getSubtasks); // GET /tasks/:id/subtasks - получить все подзадачи задачи
router.patch("/:id/parent", updateTaskParent); // PATCH /tasks/:id/parent - изменить родительскую задачу

export default router;