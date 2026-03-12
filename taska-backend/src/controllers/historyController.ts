// src/controllers/historyController.ts

import { Request, Response } from 'express';
import historyService from '../services/historyService.js';
import prisma from '../db.js';
import winston from 'winston';

class HistoryController {
  async getUserHistoryByPrivateId(req: Request, res: Response) {
    const { privateId } = req.params;
    
    winston.info(`getUserHistoryByPrivateId called with privateId = ${privateId}`);
    
    if (!privateId || !privateId.startsWith('priv_')) {
      winston.warn(`Invalid privateId format: ${privateId}`);
      return res.status(400).json({ error: 'Invalid privateId format' });
    }
    
    try {
      // First find the user by privateId
      const user = await prisma.user.findUnique({
        where: { privateId }
      });
      
      if (!user) {
        winston.warn(`No user found with privateId = ${privateId}`);
        return res.status(404).json({ error: 'User not found' });
      }
      
      winston.info(`Found user with id = ${user.id} for privateId = ${privateId}`);
      
      // Then get history for that user
      const history = await historyService.getUserHistory(user.id);
      winston.info(`Service returned ${history.length} entries for userId = ${user.id}`);
      res.json(history);
    } catch (error) {
      winston.error("getUserHistoryByPrivateId error:", error);
      res.status(500).json({ error: 'Error retrieving user history' });
    }
  }

  async getUserHistory(req: Request, res: Response) {
    const userId = parseInt(req.params.userId, 10);

    console.log("Controller: getUserHistory called with userId =", userId);

    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid userId' });
    }

    try {
      const history = await historyService.getUserHistory(userId);
      console.log("Service returned", history.length, "entries for userId =", userId);
      res.json(history);
    } catch (error) {
      console.error("Controller: getUserHistory error =", error);
      res.status(500).json({ error: 'Error retrieving user history' });
    }
  }

  async getEntityHistory(req: Request, res: Response) {
    const { entityType, entityId } = req.params;
    const parsedEntityId = parseInt(entityId, 10);

    if (isNaN(parsedEntityId)) {
      return res.status(400).json({ error: 'Invalid entityId' });
    }

    try {
      const history = await historyService.getEntityHistory(entityType, parsedEntityId);
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: 'Error retrieving entity history' });
    }
  }
}

export default new HistoryController();
