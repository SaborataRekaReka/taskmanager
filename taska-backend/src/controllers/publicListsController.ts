// controllers/publicListsController.ts
import { Request, Response } from "express";
import prisma from "../db.js";
import winston from "winston";

/**
 * GET /public-lists/:shareableLink
 * Возвращает публичный список по его shareableLink.
 */
export async function getPublicList(req: Request, res: Response) {
  try {
    const { shareableLink } = req.params;
    winston.info(`Received request for list with shareableLink: ${shareableLink}`);

    if (!shareableLink) {
      winston.warn('Missing shareableLink parameter');
      return res.status(400).json({ error: "Missing shareableLink" });
    }

    const list = await prisma.list.findFirst({
      where: { 
        shareableLink: shareableLink 
      },
      select: {
        id: true,
        title: true,
        icon: true,
        shareableLink: true,
        canEdit: true,
        tasks: {
          select: {
            id: true,
            title: true,
            completed: true,
            order: true
          },
          orderBy: {
            order: 'asc'
          }
        }
      }
    });

    if (!list) {
      winston.warn(`List not found for shareableLink: ${shareableLink}`);
      return res.status(404).json({ error: "List not found" });
    }

    winston.info(`Successfully found list: ${list.id}`);
    return res.json(list);
  } catch (error) {
    winston.error("Error in getPublicList:", error);
    return res.status(500).json({ error: "Failed to get public list" });
  }
}

// Добавляем функцию обновления публичного списка
export async function updatePublicList(req: Request, res: Response) {
  try {
    const { shareableLink } = req.params;
    const { title, icon } = req.body;

    if (!shareableLink) {
      return res.status(400).json({ error: "Missing shareableLink" });
    }

    const list = await prisma.list.findFirst({
      where: { shareableLink }
    });

    if (!list) {
      return res.status(404).json({ error: "List not found" });
    }

    if (!list.canEdit) {
      return res.status(403).json({ error: "List is not editable" });
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (icon !== undefined) updateData.icon = icon;

    const updatedList = await prisma.list.update({
      where: { id: list.id },
      data: updateData,
      include: { tasks: true }
    });

    return res.json(updatedList);
  } catch (error) {
    winston.error("Error in updatePublicList:", error);
    return res.status(500).json({ error: "Failed to update public list" });
  }
}
