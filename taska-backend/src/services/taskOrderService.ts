import { PrismaClient } from '@prisma/client';
import historyService from './historyService.js';

const prisma = new PrismaClient();

class TaskOrderService {
  /**
   * Updates the order of a task and handles all side effects
   * Only creates history entry for the primary task being moved
   */
  async updateTaskOrder(taskId: number, newOrder: number, userId: number) {
    // Get the task that's being moved
    const taskToMove = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, order: true, listId: true, title: true }
    });

    if (!taskToMove) {
      throw new Error(`Task with ID ${taskId} not found`);
    }

    const oldOrder = taskToMove.order;

    // Get all tasks in the same list
    const tasksInList = await prisma.task.findMany({
      where: { listId: taskToMove.listId },
      orderBy: { order: 'asc' },
      select: { id: true, order: true }
    });

    // Update orders in a transaction to ensure consistency
    await prisma.$transaction(async (prisma) => {
      // Update the primary task first
      await prisma.task.update({
        where: { id: taskId },
        data: { order: newOrder }
      });

      // Update other affected tasks
      if (newOrder > oldOrder) {
        // Moving down - shift tasks in between old and new positions up
        await prisma.task.updateMany({
          where: {
            listId: taskToMove.listId,
            order: { gt: oldOrder, lte: newOrder },
            id: { not: taskId }
          },
          data: { order: { decrement: 1 } }
        });
      } else if (newOrder < oldOrder) {
        // Moving up - shift tasks in between new and old positions down
        await prisma.task.updateMany({
          where: {
            listId: taskToMove.listId,
            order: { gte: newOrder, lt: oldOrder },
            id: { not: taskId }
          },
          data: { order: { increment: 1 } }
        });
      }
    });

    // Create history entry ONLY for the primary task
    await historyService.createHistoryEntry({
      userId,
      actionType: 'update',
      entityType: 'task',
      entityId: taskId,
      field: 'order',
      oldValue: oldOrder,
      newValue: newOrder,
      isPrimaryChange: true
    });

    return taskToMove;
  }

  // Аналогичный метод для списков можно добавить позже
}

export default new TaskOrderService();
