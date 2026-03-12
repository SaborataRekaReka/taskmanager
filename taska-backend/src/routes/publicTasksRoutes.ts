import { Router } from "express";
import { createPublicTask } from "../controllers/publicTasksController.js";

const router = Router();

// POST /public/tasks
router.post("/", createPublicTask);

export default router;
