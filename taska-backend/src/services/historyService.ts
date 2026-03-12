// src/services/historyService.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type HistoryEntryParams = {
  userId: number;
  actionType: string;
  entityType: string;
  entityId: number;
  field?: string;
  oldValue?: any;
  newValue?: any;
  isPrimaryChange?: boolean; // Новый параметр для отличия основного изменения от вторичных
};

class HistoryService {
  // Переменная для отслеживания последнего изменения порядка задачи
  private lastOrderChange: { 
    entityId?: number, 
    entityType?: string, 
    timestamp?: number 
  } = {};

  async createHistoryEntry(params: HistoryEntryParams) {
    const { userId, actionType, entityType, entityId, field, oldValue, newValue, isPrimaryChange = true } = params;

    // Skip icon updates completely
    if (field === "icon" || 
        (actionType === "UPDATE" && 
         entityType === "LIST" && 
         typeof newValue === 'object' && 
         'icon' in newValue && 
         Object.keys(newValue).length === 1)) {
      console.log(`Skipping history entry for icon update for ${entityType} ${entityId}`);
      return null;
    }

    // Для изменений порядка делаем специальную логику
    if (field === "order") {
      const now = Date.now();
      
      // Проверяем, не было ли недавнего изменения порядка для этого типа сущности
      if (
        this.lastOrderChange.entityType === entityType && 
        this.lastOrderChange.timestamp && 
        (now - this.lastOrderChange.timestamp < 1000) // Если прошло меньше 1 секунды с последнего изменения
      ) {
        // Фиксируем только первую запись для списка, остальные игнорируем
        if (this.lastOrderChange.entityId !== entityId) {
          console.log(`Пропускаем создание истории для ${entityType} ${entityId} - уже зафиксировано изменение для ${this.lastOrderChange.entityId}`);
          return null;
        }
      } else {
        // Запоминаем это как первое изменение в группе
        this.lastOrderChange = {
          entityId,
          entityType,
          timestamp: now
        };
        console.log(`Зафиксировано первое изменение порядка для ${entityType} ${entityId}`);
      }
    }

    // Пропускаем создание истории для вторичных изменений порядка
    if (field === "order" && isPrimaryChange === false) {
      console.log(`Пропускаем создание истории для вторичного изменения порядка ${entityType} ${entityId}`);
      return null;
    }

    // For order updates and other field updates, we want to include the entity title
    let enrichedNewValue = newValue;
    let enrichedOldValue = oldValue;
    
    if (entityType.toLowerCase() === "task") {
      try {
        // Fetch the task title
        const task = await prisma.task.findUnique({
          where: { id: entityId },
          select: { title: true }
        });
        
        if (task && task.title) {
          // Always include the title in the newValue for tasks
          if (typeof newValue === 'object' && newValue !== null) {
            // If it's already an object, add title to it
            enrichedNewValue = { 
              ...newValue,
              title: task.title 
            };
          } else {
            // Otherwise create a new object with the title and original value
            enrichedNewValue = { 
              value: newValue, 
              title: task.title 
            };
          }
        }
      } catch (error) {
        console.error("Failed to fetch task title for history:", error);
      }
    } else if (entityType.toLowerCase() === "list") {
      // Do the same for lists
      try {
        const list = await prisma.list.findUnique({
          where: { id: entityId },
          select: { title: true }
        });
        
        if (list && list.title) {
          if (typeof newValue === 'object' && newValue !== null) {
            enrichedNewValue = { 
              ...newValue,
              title: list.title 
            };
          } else {
            enrichedNewValue = { 
              value: newValue, 
              title: list.title 
            };
          }
        }
      } catch (error) {
        console.error("Failed to fetch list title for history:", error);
      }
    }

    return prisma.historyLog.create({
      data: {
        userId,
        actionType,
        entityType,
        entityId,
        field,
        oldValue: enrichedOldValue,
        newValue: enrichedNewValue,
      },
    });
  }

  async getUserHistory(userId: number) {
    console.log("historyService.getUserHistory: userId =", userId);
    const result = await prisma.historyLog.findMany({
      where: { userId },
      orderBy: { timestamp: 'desc' },
    });
    console.log("DB returned", result.length, "history entries");
    return result;
  }

  async getEntityHistory(entityType: string, entityId: number) {
    return prisma.historyLog.findMany({
      where: { entityType, entityId },
      orderBy: { timestamp: 'desc' },
    });
  }
}

export default new HistoryService();
