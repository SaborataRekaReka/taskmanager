import { Request, Response } from "express";
import prisma from "../db.js";
import winston from "winston";
import { nanoid } from "nanoid";
import historyService from "../services/historyService.js";

/**
 * GET /tasks
 */
export async function getAllTasks(req: Request, res: Response) {
  winston.debug("getAllTasks: Received request", { query: req.query });
  try {
    const { privateId } = req.query;

    if (!privateId) {
      winston.warn("getAllTasks: Missing privateId");
      return res.status(400).json({ error: "Missing privateId" });
    }

    winston.debug(`getAllTasks: Looking for user with privateId: ${privateId}`);
    let user = await prisma.user.findUnique({
      where: { privateId: String(privateId) },
    });

    if (!user) {
      winston.info(
        `getAllTasks: User not found for privateId ${privateId}. Creating new user.`
      );
      const newPrivateId = `priv_${nanoid(10)}`;
      const newPublicId = `pub_${nanoid(10)}`;

      user = await prisma.user.create({
        data: {
          privateId: newPrivateId,
          publicId: newPublicId,
        },
      });
      winston.debug("getAllTasks: New user created", { user });
    } else {
      winston.debug("getAllTasks: User found", { user });
    }

    // Получаем все доступные списки (owned + shared)
    winston.debug("getAllTasks: Fetching available lists for user", {
      userId: user.id,
    });
    const availableLists = await prisma.list.findMany({
      where: {
        OR: [
          { userId: user.id },
          {
            userLists: {
              some: { userId: user.id },
            },
          },
        ],
      },
      select: { id: true },
    });
    winston.debug("getAllTasks: Available lists fetched", { availableLists });

    const listIds = availableLists.map((list) => list.id);
    winston.debug("getAllTasks: List IDs", { listIds });

    // Получаем задачи из всех доступных списков с подзадачами (только 1 уровень)
    const tasks = await prisma.task.findMany({
      where: {
        listId: {
          in: listIds,
        },
        parentId: null, // Берем только верхнеуровневые задачи
      },
      orderBy: { order: "asc" },
      include: {
        list: {
          select: {
            id: true,
            title: true,
            icon: true,
            shareableLink: true,
            canEdit: true,
            userId: true,
          },
        },
        subTasks: {
          orderBy: { order: "asc" },
          include: {
            list: {
              select: {
                id: true,
                title: true,
                icon: true,
              },
            },
            _count: {
              select: { subTasks: true }
            }
          }
        },
        _count: {
          select: { subTasks: true }
        }
      },
    });
    winston.debug("getAllTasks: Tasks fetched", { tasks });

    // Добавляем информацию о правах доступа к каждой задаче
    const enhancedTasks = tasks.map((task) => ({
      ...task,
      canEdit: task.list?.userId === user.id || task.list?.canEdit || false,
    }));
    winston.info(`getAllTasks: Returning ${enhancedTasks.length} tasks`);
    res.json(enhancedTasks);
  } catch (err) {
    winston.error("Error in getAllTasks:", err);
    res.status(500).json({ error: "Failed to get tasks" });
  }
}

/**
 * POST /tasks
 */
export async function createTask(req: Request, res: Response) {
  winston.debug("createTask: Received request", { body: req.body });
  try {
    const { privateId, title, fromName, listId, priority, deadline, parentId, activeListId } = req.body;

    if (!privateId || !title) {
      winston.warn("createTask: Missing privateId or title", { privateId, title });
      return res.status(400).json({ error: "Missing privateId or title" });
    }

    winston.debug(`createTask: Looking for user with privateId: ${privateId}`);
    const user = await prisma.user.findUnique({
      where: { privateId },
    });

    if (!user) {
      winston.warn(`createTask: User not found for privateId ${privateId}`);
      return res.status(404).json({ error: "User not found" });
    }

    // Определяем listId для новой задачи
    let taskListId = listId;
    
    // Если указан parentId, проверяем родительскую задачу и берем её listId
    if (parentId) {
      winston.debug(`createTask: parentId provided, checking parent task`, { parentId });
      const parentTask = await prisma.task.findUnique({
        where: { id: Number(parentId) },
      });
      
      if (!parentTask) {
        winston.warn("createTask: Parent task not found", { parentId });
        return res.status(404).json({ error: "Parent task not found" });
      }
      
      // Проверяем, владеет ли пользователь родительской задачей
      if (parentTask.userId !== user.id) {
        winston.warn("createTask: User doesn't own parent task", { userId: user.id, parentTaskUserId: parentTask.userId });
        return res.status(403).json({ error: "Not authorized to create subtask for this task" });
      }
      
      // Используем listId родительской задачи
      taskListId = parentTask.listId;
      winston.debug("createTask: Using parent task's listId", { taskListId });
    }
    else if (!taskListId) {
      // Проверяем, есть ли активный список у пользователя
      if (activeListId) {
        winston.debug("createTask: activeListId provided, checking if list exists", { activeListId });
        const activeList = await prisma.list.findFirst({
          where: {
            id: Number(activeListId),
            OR: [
              { userId: user.id },
              {
                userLists: {
                  some: { userId: user.id },
                },
              },
            ],
          },
        });

        if (activeList) {
          taskListId = activeList.id;
          winston.debug("createTask: Using active list", { taskListId });
        } else {
          winston.warn("createTask: Active list not found, falling back to default", { activeListId });
        }
      }
      
      // Если активный список не указан или не найден, используем Personal
      if (!taskListId) {
        winston.debug("createTask: listId not provided, searching for default 'Personal' list", { userId: user.id });
        const personalList = await prisma.list.findFirst({
          where: {
            userId: user.id,
            title: "Personal",
            isDefault: true,
          },
        });

        if (!personalList) {
          winston.warn("createTask: Default Personal list not found", { userId: user.id });
          return res.status(400).json({ error: "Default Personal list not found" });
        }

        taskListId = personalList.id;
        winston.debug("createTask: Using default listId", { taskListId });
      }
    }

    // Определяем order для новой задачи
    winston.debug("createTask: Determining order for new task");
    const lastTask = await prisma.task.findFirst({
      where: { userId: user.id },
      orderBy: { order: "desc" },
    });
    const newOrder = lastTask ? lastTask.order + 1 : 0;
    winston.debug("createTask: New task order", { newOrder });

    // Парсим deadline
    let parsedDeadline = deadline ? new Date(deadline) : undefined;
    if (parsedDeadline && isNaN(parsedDeadline.getTime())) {
      winston.warn(`createTask: Invalid deadline format`, { deadline });
      parsedDeadline = undefined;
    }

    // 1) Если priority не передан, ставим 2 (Medium)
    // 2) Иначе преобразуем к числу
    const parsedPriority = priority === undefined ? 2 : Number(priority);

    // Добавляем parentId в создание задачи
    winston.debug("createTask: Creating task with data", {
      title,
      userId: user.id,
      order: newOrder,
      listId: taskListId,
      fromName,
      priority: parsedPriority,
      deadline: parsedDeadline,
      parentId: parentId ? Number(parentId) : undefined,
    });

    const task = await prisma.task.create({
      data: {
        title,
        userId: user.id,
        order: newOrder,
        fromName: fromName || undefined,
        listId: taskListId,
        priority: parsedPriority, // По умолчанию = 2 (Medium)
        deadline: parsedDeadline,
        parentId: parentId ? Number(parentId) : undefined,
      },
      include: {
        subTasks: true,
        _count: {
          select: { subTasks: true }
        }
      }
    });

    winston.info("createTask: Task created successfully", { task });
    
    // Get list information to include in history
    const list = await prisma.list.findUnique({
      where: { id: taskListId },
      select: {
        id: true,
        title: true
      }
    });
    
    // Log task creation to history with list information
    try {
      await historyService.createHistoryEntry({
        userId: user.id,
        actionType: "CREATE",
        entityType: "TASK",
        entityId: task.id,
        newValue: {
          ...task,
          listInfo: list // Include list info in the history entry
        },
      });
      winston.debug("createTask: History entry created for task creation with list info");
    } catch (historyErr) {
      winston.error("Failed to create history entry for task creation:", historyErr);
    }
    
    res.status(201).json(task);
  } catch (err) {
    winston.error("Error in createTask:", err);
    res.status(500).json({ error: "Failed to create task" });
  }
}

/**
 * GET /tasks/:id/subtasks
 * Получение всех подзадач для конкретной задачи
 */
export async function getSubtasks(req: Request, res: Response) {
  winston.debug("getSubtasks: Received request", { params: req.params, query: req.query });
  try {
    const { id } = req.params;
    const { privateId } = req.query;

    if (!id || !privateId) {
      winston.warn("getSubtasks: Missing task ID or privateId", { id, privateId });
      return res.status(400).json({ error: "Missing task ID or privateId" });
    }

    // Проверяем существование пользователя
    winston.debug(`getSubtasks: Looking for user with privateId: ${privateId}`);
    const user = await prisma.user.findUnique({
      where: { privateId: String(privateId) },
    });

    if (!user) {
      winston.warn(`getSubtasks: User not found for privateId ${privateId}`);
      return res.status(404).json({ error: "User not found" });
    }

    // Находим задачу, чтобы убедиться, что она принадлежит пользователю
    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
    });

    if (!task) {
      winston.warn("getSubtasks: Task not found", { id });
      return res.status(404).json({ error: "Task not found" });
    }

    if (task.userId !== user.id) {
      winston.warn("getSubtasks: User doesn't own task", { userId: user.id, taskUserId: task.userId });
      return res.status(403).json({ error: "Not authorized to access this task" });
    }

    // Получаем все подзадачи данной задачи
    const subtasks = await prisma.task.findMany({
      where: { parentId: Number(id) },
      orderBy: { order: "asc" },
      include: {
        subTasks: {
          orderBy: { order: "asc" },
        },
        _count: {
          select: { subTasks: true }
        }
      }
    });

    winston.info(`getSubtasks: Returning ${subtasks.length} subtasks for task ${id}`);
    res.json(subtasks);
  } catch (err) {
    winston.error("Error in getSubtasks:", err);
    res.status(500).json({ error: "Failed to get subtasks" });
  }
}

/**
 * PATCH /tasks/:id/parent
 * Обновление родительской задачи (превращение обычной задачи в подзадачу или наоборот)
 */
export async function updateTaskParent(req: Request, res: Response) {
  winston.debug("updateTaskParent: Received request", { params: req.params, body: req.body });
  try {
    const { id } = req.params;
    const { parentId, privateId } = req.body;

    winston.info(`updateTaskParent: Called for task ${id}, new parentId: ${parentId || 'null'}`);

    if (!privateId) {
      winston.warn("updateTaskParent: Missing privateId", { id });
      return res.status(400).json({ error: "Missing privateId" });
    }

    // Проверяем существование пользователя
    const user = await prisma.user.findUnique({
      where: { privateId: String(privateId) },
    });

    if (!user) {
      winston.warn(`updateTaskParent: User not found for privateId ${privateId}`);
      return res.status(404).json({ error: "User not found" });
    }

    // Находим задачу, которую нужно обновить
    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
    });

    if (!task) {
      winston.warn("updateTaskParent: Task not found", { id });
      return res.status(404).json({ error: "Task not found" });
    }

    if (task.userId !== user.id) {
      winston.warn("updateTaskParent: User doesn't own task", { userId: user.id, taskUserId: task.userId });
      return res.status(403).json({ error: "Not authorized to update this task" });
    }

    // Проверяем родительскую задачу, если она указана
    if (parentId) {
      const parentTask = await prisma.task.findUnique({
        where: { id: Number(parentId) },
      });

      if (!parentTask) {
        winston.warn("updateTaskParent: Parent task not found", { parentId });
        return res.status(404).json({ error: "Parent task not found" });
      }

      if (parentTask.userId !== user.id) {
        winston.warn("updateTaskParent: User doesn't own parent task", { userId: user.id, parentTaskUserId: parentTask.userId });
        return res.status(403).json({ error: "Not authorized to use this parent task" });
      }

      // Проверяем, чтобы не создавать циклические зависимости
      if (Number(id) === Number(parentId)) {
        winston.warn("updateTaskParent: Cannot set task as its own parent", { id, parentId });
        return res.status(400).json({ error: "Cannot set task as its own parent" });
      }

      // Проверяем, не является ли новая родительская задача потомком текущей
      // Это сложнее и требует рекурсивной проверки
      let currentCheckId = parentTask.parentId;
      while (currentCheckId) {
        if (currentCheckId === Number(id)) {
          winston.warn("updateTaskParent: Circular dependency detected", { id, parentId });
          return res.status(400).json({ error: "Cannot create circular dependency" });
        }
        
        const nextParent = await prisma.task.findUnique({
          where: { id: currentCheckId },
          select: { parentId: true }
        });
        
        if (!nextParent) break;
        currentCheckId = nextParent.parentId;
      }
    }

    // Сохраняем старое значение для истории
    const oldParentId = task.parentId;

    // Выполняем обновление parentId (или устанавливаем null для превращения в обычную задачу)
    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: { 
        parentId: parentId ? Number(parentId) : null 
      },
      include: {
        subTasks: true,
        _count: {
          select: { subTasks: true }
        }
      }
    });

    winston.info(`updateTaskParent: Task ${id} updated with new parentId: ${parentId || 'null'}`);

    // Логируем в историю
    try {
      await historyService.createHistoryEntry({
        userId: user.id,
        actionType: parentId ? "CONVERT_TO_SUBTASK" : "CONVERT_TO_TASK",
        entityType: "TASK",
        entityId: Number(id),
        field: "parentId",
        oldValue: oldParentId,
        newValue: parentId ? Number(parentId) : null,
      });
      winston.debug("updateTaskParent: History entry created");
    } catch (historyErr) {
      winston.error("Failed to create history entry for task parent update:", historyErr);
    }

    res.json(updatedTask);
  } catch (err) {
    winston.error("Error in updateTaskParent:", err);
    res.status(500).json({ error: "Failed to update task parent" });
  }
}

/**
 * PATCH /tasks/:id
 * Логика «частичного» обновления
 */
export async function updateTask(req: Request, res: Response) {
  winston.debug("updateTask: Received request", { params: req.params, body: req.body });
  try {
    const { id } = req.params;
    const { privateId, title, completed, listId, deadline, priority } = req.body; 

    if (!id) {
      winston.warn("updateTask: Missing task ID");
      return res.status(400).json({ error: "Missing task ID" });
    }

    winston.debug("updateTask: Fetching task", { id });
    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
      include: { list: true },
    });

    if (!task) {
      winston.warn("updateTask: Task not found", { id });
      return res.status(404).json({ error: "Task not found" });
    }

    winston.debug("updateTask: Checking permissions for update", { task, privateId });
    if (task.list?.shareableLink) {
      const user = await prisma.user.findUnique({
        where: { privateId: String(privateId) },
      });
      if (!user) {
        winston.warn("updateTask: User not found for shareable task", { privateId });
        return res.status(403).json({ error: "Not authorized to update this task" });
      }
      if (task.userId !== user.id && !task.list.canEdit) {
        winston.warn("updateTask: User not authorized to update task", { userId: user.id, taskUserId: task.userId });
        return res.status(403).json({ error: "List is not editable" });
      }
    } else {
      const user = await prisma.user.findUnique({
        where: { privateId: String(privateId) },
      });
      if (!user || task.userId !== user.id) {
        winston.warn("updateTask: User not authorized for private task update", { privateId, taskUserId: task.userId });
        return res.status(403).json({ error: "Not authorized to update this task" });
      }
    }

    const dataToUpdate: any = {};
    if (typeof title === "string") {
      dataToUpdate.title = title;
      winston.debug("updateTask: Title will be updated", { title });
    }
    
    // Track if completion status is being changed specifically
    const isCompletionStatusChange = typeof completed === "boolean";
    
    if (isCompletionStatusChange) {
      dataToUpdate.completed = completed;
      winston.debug("updateTask: Completed status will be updated", { completed });
    }
    
    if (listId) {
      dataToUpdate.listId = parseInt(listId);
      winston.debug("updateTask: listId will be updated", { listId: dataToUpdate.listId });
    }
    if (deadline) {
      const parsedDeadline = new Date(deadline);
      if (!isNaN(parsedDeadline.getTime())) {
        dataToUpdate.deadline = parsedDeadline;
      }
    }

    // Если пришло priority, обновим (1=Low,2=Medium,3=High)
    if (priority !== undefined) {
      dataToUpdate.priority = Number(priority);
      winston.debug("updateTask: Priority will be updated", { priority });
    }

    // Save the old task state before updating
    const oldTask = { ...task };
    
    winston.debug("updateTask: Updating task with data", { dataToUpdate });
    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: dataToUpdate,
    });
    winston.info("updateTask: Task updated successfully", { updatedTask });
    
    // Log task update to history
    try {
      if (isCompletionStatusChange) {
        // Create a specialized history entry for completion status changes
        await historyService.createHistoryEntry({
          userId: task.userId,
          actionType: completed ? "COMPLETE" : "INCOMPLETE", // Use specific action types
          entityType: "TASK",
          entityId: task.id,
          field: "completed",
          oldValue: oldTask.completed,
          newValue: completed,
        });
        winston.debug(`updateTask: History entry created for task ${completed ? "completion" : "incompletion"}`);
      } else {
        // For other updates, create a general update entry
        await historyService.createHistoryEntry({
          userId: task.userId,
          actionType: "UPDATE",
          entityType: "TASK",
          entityId: task.id,
          oldValue: oldTask,
          newValue: updatedTask,
        });
        winston.debug("updateTask: History entry created for task update");
      }
    } catch (historyErr) {
      winston.error("Failed to create history entry for task update:", historyErr);
    }
    
    res.json(updatedTask);
  } catch (err) {
    winston.error("Error in updateTask:", err);
    res.status(500).json({ error: "Failed to update task" });
  }
}

/**
 * DELETE /tasks/:id
 */
export async function deleteTask(req: Request, res: Response) {
  winston.debug("deleteTask: Received request", { params: req.params, query: req.query });
  try {
    const { id } = req.params;
    const { privateId } = req.query;

    if (!privateId || !id) {
      winston.warn("deleteTask: Missing privateId or task ID", { privateId, id });
      return res.status(400).json({ error: "Missing privateId or task ID" });
    }

    winston.debug("deleteTask: Fetching user with privateId", { privateId });
    const user = await prisma.user.findUnique({
      where: { privateId: String(privateId) },
    });

    if (!user) {
      winston.warn("deleteTask: User not found", { privateId });
      return res.status(404).json({ error: "User not found" });
    }

    winston.debug("deleteTask: Fetching task", { id });
    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
    });

    if (!task || task.userId !== user.id) {
      winston.warn("deleteTask: Task not found or unauthorized", { task, userId: user.id });
      return res.status(403).json({ error: "Not authorized to delete this task" });
    }

    // Store task details before deletion for history
    const taskToDelete = { ...task };
    
    winston.debug("deleteTask: Deleting task", { id });
    await prisma.task.delete({
      where: { id: Number(id) },
    });

    winston.info("deleteTask: Task deleted successfully", { id });
    
    // Log task deletion to history
    try {
      await historyService.createHistoryEntry({
        userId: user.id,
        actionType: "DELETE",
        entityType: "TASK",
        entityId: task.id,
        oldValue: taskToDelete,
      });
      winston.debug("deleteTask: History entry created for task deletion");
    } catch (historyErr) {
      winston.error("Failed to create history entry for task deletion:", historyErr);
    }
    
    res.sendStatus(204);
  } catch (err) {
    winston.error("Error in deleteTask:", err);
    res.status(500).json({ error: "Failed to delete task" });
  }
}

/**
 * POST /tasks/updateOrder
 */
export async function updateTasksOrder(req: Request, res: Response) {
  winston.debug("updateTasksOrder: Received request", { body: req.body });
  try {
    const { tasks: tasksOrder } = req.body;
    if (!Array.isArray(tasksOrder)) {
      winston.warn("updateTasksOrder: Invalid tasks data", { tasksOrder });
      return res.status(400).json({ error: "Invalid tasks data" });
    }
    for (let index = 0; index < tasksOrder.length; index++) {
      const taskId = tasksOrder[index].id;
      
      // Get task with its current order before updating
      const task = await prisma.task.findUnique({
        where: { id: Number(taskId) },
      });
      
      if (!task) continue;
      
      const previousOrder = task.order;
      winston.debug("updateTasksOrder: Updating task order", {
        taskId,
        previousOrder,
        newOrder: index,
      });
      
      const updatedTask = await prisma.task.update({
        where: { id: Number(taskId) },
        data: { order: index },
      });
      
      // Log task order change to history
      try {
        await historyService.createHistoryEntry({
          userId: updatedTask.userId,
          actionType: "UPDATE",
          entityType: "TASK",
          entityId: updatedTask.id,
          field: "order",
          oldValue: previousOrder,
          newValue: index,
        });
        winston.debug("updateTasksOrder: History entry created for order change");
      } catch (historyErr) {
        winston.error("Failed to create history entry for task order update:", historyErr);
      }
    }
    winston.info(`updateTasksOrder: Updated order for ${tasksOrder.length} tasks`);
    return res.status(200).json({ success: true });
  } catch (err) {
    winston.error("Error in updateTasksOrder:", err);
    return res.status(500).json({ error: "Failed to update tasks order" });
  }
}

/**
 * PATCH /tasks/:id/list
 */
export async function updateTaskList(req: Request, res: Response) {
  winston.debug("updateTaskList: Received request", {
    params: req.params,
    body: req.body,
  });
  try {
    const { id } = req.params; // ID задачи
    const { listId } = req.body; // Новый listId

    winston.info(`updateTaskList: Called with taskId: ${id}, listId: ${listId}`);

    if (!listId) {
      winston.warn("updateTaskList: Missing listId", { taskId: id });
      return res.status(400).json({ error: "Missing listId" });
    }

    winston.debug("updateTaskList: Fetching task", { taskId: id });
    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
      include: { list: true } // Получаем информацию о текущем списке для истории
    });
    winston.debug("updateTaskList: Task found", { task });

    if (!task) {
      winston.warn("updateTaskList: Task not found", { taskId: id });
      return res.status(404).json({ error: "Task not found" });
    }

    winston.debug("updateTaskList: Fetching list", { listId });
    const newList = await prisma.list.findFirst({
      where: {
        id: parseInt(listId),
        userId: task.userId,
      },
    });
    winston.debug("updateTaskList: List found", { list: newList });

    if (!newList) {
      winston.warn("updateTaskList: List not found or not owned by user", {
        listId,
        taskUserId: task.userId,
      });
      return res
        .status(404)
        .json({ error: "List not found or not owned by the user" });
    }

    // Save old list data for history
    const oldList = task.list;
    const oldListId = task.listId;
    
    winston.debug("updateTaskList: Updating task list", {
      taskId: id,
      oldListId,
      newListId: listId,
    });
    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: { listId: parseInt(listId) },
    });
    winston.info("updateTaskList: Task list updated", { updatedTask });
    
    // Добавим дополнительный debug-вывод для диагностики
    winston.debug("updateTaskList: Old and new lists for history", { 
      oldList: { id: oldListId, title: oldList?.title }, 
      newList: { id: newList.id, title: newList.title }
    });
    
    // Log task list change to history with enriched data and clear structure
    try {
      await historyService.createHistoryEntry({
        userId: updatedTask.userId,
        actionType: "MOVE",
        entityType: "TASK",
        entityId: updatedTask.id,
        field: "listId",
        oldValue: { 
          id: oldListId, 
          listTitle: oldList?.title || `List #${oldListId}`, // Изменено: используем listTitle вместо title
          taskTitle: task.title 
        },
        newValue: { 
          id: newList.id,
          listTitle: newList.title || `List #${newList.id}`, // Изменено: используем listTitle вместо title
          taskTitle: task.title
        }
      });
      winston.debug("updateTaskList: History entry created for list change");
    } catch (historyErr) {
      winston.error("Failed to create history entry for task list update:", historyErr);
    }
    
    return res.json(updatedTask);
  } catch (error) {
    winston.error("Error in updateTaskList:", error);
    return res.status(500).json({ error: "Failed to update task list" });
  }
}

/**
 * PATCH /tasks/:id/priority
 */
export async function updateTaskPriority(req: Request, res: Response) {
  winston.debug("updateTaskPriority: Received request", {
    params: req.params,
    body: req.body,
  });
  try {
    const { id } = req.params; // ID задачи
    const { priority, privateId } = req.body; // Новый приоритет и идентификатор пользователя

    winston.info(`updateTaskPriority: Called with taskId: ${id}, priority: ${priority}`);

    if (priority === undefined) {
      winston.warn("updateTaskPriority: Missing priority", { taskId: id });
      return res.status(400).json({ error: "Missing priority" });
    }

    winston.debug("updateTaskPriority: Fetching task", { taskId: id });
    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
    });
    winston.debug("updateTaskPriority: Task found", { task });

    if (!task) {
      winston.warn("updateTaskPriority: Task not found", { taskId: id });
      return res.status(404).json({ error: "Task not found" });
    }

    // Проверка авторизации пользователя
    if (privateId) {
      const user = await prisma.user.findUnique({
        where: { privateId: String(privateId) },
      });

      if (!user || task.userId !== user.id) {
        winston.warn("updateTaskPriority: User not authorized", { privateId });
        return res.status(403).json({ error: "Not authorized to update this task" });
      }
    }

    // Сохраняем старое значение приоритета для истории
    const oldPriority = task.priority;
    const numericPriority = Number(priority);
    
    winston.debug("updateTaskPriority: Updating task priority", {
      taskId: id,
      oldPriority,
      newPriority: numericPriority,
    });

    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: { priority: numericPriority },
    });
    winston.info("updateTaskPriority: Task priority updated", { updatedTask });
    
    // Создаем запись в истории с типом UPDATE и полем priority
    try {
      await historyService.createHistoryEntry({
        userId: updatedTask.userId,
        actionType: "UPDATE",
        entityType: "TASK",
        entityId: updatedTask.id,
        field: "priority",
        oldValue: oldPriority,
        newValue: numericPriority,
      });
      winston.debug("updateTaskPriority: History entry created for priority change");
    } catch (historyErr) {
      winston.error("Failed to create history entry for task priority update:", historyErr);
    }
    
    return res.json(updatedTask);
  } catch (error) {
    winston.error("Error in updateTaskPriority:", error);
    return res.status(500).json({ error: "Failed to update task priority" });
  }
}
