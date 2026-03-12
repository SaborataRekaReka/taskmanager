// src/routes/historyRoutes.ts

import { Router } from 'express';
import historyController from '../controllers/historyController.js';

const router = Router();

// Routes for history
router.get('/user/private/:privateId', historyController.getUserHistoryByPrivateId);
// Защищенный метод - оставляем для внутреннего использования, но не экспонируем открыто
// router.get('/user/:userId', historyController.getUserHistory);
router.get('/entity/:entityType/:entityId', historyController.getEntityHistory);

export default router;
