import { Request, Response } from "express";
import prisma from "../db.js";
import winston from "winston";
import { nanoid } from "nanoid";
import historyService from "../services/historyService.js";

/**
 * GET /lists
 * Возвращает все списки пользователя (по privateId).
 * Аналогично tasksController, если user не существует, создаём.
 * При создании пользователя добавляем три списка: Personal, Work, Incoming (isDefault = true).
 */
export async function getAllLists(req: Request, res: Response) {
    try {
        const { privateId } = req.query;
        if (!privateId) {
            return res.status(400).json({ error: "Missing privateId" });
        }

        let user = await prisma.user.findUnique({
            where: { privateId: String(privateId) },
        });

        // Если нет user, создаём с random ID, затем создаём 3 дефолтных списка
        if (!user) {
            const newPrivateId = `priv_${nanoid(10)}`;
            const newPublicId = `pub_${nanoid(10)}`;

            user = await prisma.user.create({
                data: {
                    privateId: newPrivateId,
                    publicId: newPublicId,
                },
            });

            // Создаём три дефолтных списка для нового пользователя
            await prisma.list.createMany({
                data: [
                    { userId: user.id, title: "Personal", order: 100, isDefault: true },
                    { userId: user.id, title: "Work", order: 101, isDefault: true },
                    { userId: user.id, title: "Incoming", order: 102, isDefault: true },
                ],
            });
        }

        // Get both owned and shared lists
        const lists = await prisma.list.findMany({
            where: {
                OR: [
                    { userId: user.id }, // Owned lists
                    {
                        userLists: {
                            some: { userId: user.id } // Shared lists
                        }
                    }
                ]
            },
            orderBy: { order: "asc" },
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
                tasks: true  // Add this line to include tasks in the response
            }
        });

        return res.json(lists);
    } catch (error) {
        winston.error("Error in getAllLists:", error);
        return res.status(500).json({ error: "Failed to get lists" });
    }
}

/**
 * POST /lists
 * Создаёт новый список для пользователя
 */
export async function createList(req: Request, res: Response) {
    try {
        const { privateId, title, order } = req.body;
        if (!privateId) {
            return res.status(400).json({ error: "Missing privateId" });
        }

        // Ищем user
        const user = await prisma.user.findUnique({
            where: { privateId },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Новая логика определения order для нового списка
        // Если order передан явно, используем его
        // Если нет - ищем минимальный order и вычитаем 100, чтобы новые списки создавались в начале
        let newOrder;
        if (order !== undefined) {
            newOrder = Number(order);
        } else {
            // Ищем минимальное значение order
            const firstList = await prisma.list.findFirst({
                where: { userId: user.id },
                orderBy: { order: "asc" },
            });
            
            const minOrder = firstList ? firstList.order : 0;
            // Вычитаем 100, чтобы новый список появился в начале
            newOrder = minOrder <= 0 ? minOrder - 100 : -1;
        }

        const newTitle = (typeof title === "string") ? title.trim() : "";  // Оставляем пустую строку если title не передан

        const newList = await prisma.list.create({
            data: {
                userId: user.id,
                title: newTitle,
                order: newOrder,
                isDefault: false,
            },
            // При создании нового списка возвращаем shareableLink и canEdit
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
            }
        });

        // Add history entry after successful creation
        await historyService.createHistoryEntry({
            userId: user.id,
            actionType: "CREATE",
            entityType: "LIST",
            entityId: newList.id,
            newValue: newList,
        });

        return res.status(201).json(newList);
    } catch (error) {
        winston.error("Error in createList:", error);
        return res.status(500).json({ error: "Failed to create list" });
    }
}

/**
 * PATCH /lists/:id
 * Частичное обновление: title, order (если нужно)
 * isDefault не даём менять (при желании)
 */
export async function updateList(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { privateId, title, order, icon } = req.body;

        if (!privateId) {
            return res.status(400).json({ error: "Missing privateId" });
        }

        const user = await prisma.user.findUnique({ where: { privateId } });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const list = await prisma.list.findUnique({ where: { id: Number(id) } });
        if (!list) {
            return res.status(404).json({ error: "List not found" });
        }

        // Если пользователь не владелец, проверяем, что разрешено обновлять только иконку
        if (list.userId !== user.id) {
            if (!list.canEdit) {
                return res.status(403).json({ error: "Not authorized to update this list" });
            }
            // Если title передан и отличается от текущего, или order указан – обновление недопустимо
            if ((typeof title === "string" && title.trim() !== list.title) || order !== undefined) {
                return res.status(403).json({ error: "Non-owners can only update icon" });
            }
        }

        const dataToUpdate: any = {};

        // Обновляем title только если оно изменилось (только для владельца)
        if (typeof title === "string" && title.trim() !== list.title) {
            dataToUpdate.title = title.trim();
        }
        if (order !== undefined) {
            const newOrder = Number(order);
            if (!isNaN(newOrder)) {
                dataToUpdate.order = newOrder;
            }
        }
        if (typeof icon === "string") {
            dataToUpdate.icon = icon;
        }

        if (Object.keys(dataToUpdate).length === 0) {
            return res.status(400).json({ error: "No valid fields to update" });
        }

        // Save the current state of the list before updating
        const oldList = await prisma.list.findUnique({
            where: { id: Number(id) },
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
            }
        });

        const updatedList = await prisma.list.update({
            where: { id: Number(id) },
            data: dataToUpdate,
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
            }
        });

        // Проверяем, меняется ли только название
        if (typeof title === "string" && Object.keys(req.body).length === 2) { // 2 поля: title и privateId
            try {
                // Создаем специализированную запись в историю для переименования
                await historyService.createHistoryEntry({
                    userId: user.id,
                    actionType: "RENAME",
                    entityType: "LIST",
                    entityId: list.id,
                    field: "title",
                    oldValue: list.title,
                    newValue: title,
                });
                winston.debug("updateList: History entry created for list rename");
            } catch (historyErr) {
                winston.error("Failed to create history entry for list rename:", historyErr);
            }
        } else if (typeof icon === "string" && req.body.icon !== undefined) { 
            // More robust check: if icon is present in the update, consider it an icon-only update
            // Skip creating history entry for icon updates
            winston.debug("updateList: Icon update detected - skipping history entry creation");
        } else {
            // Для других типов обновлений создаем обычную запись
            try {
                await historyService.createHistoryEntry({
                    userId: user.id,
                    actionType: "UPDATE",
                    entityType: "LIST",
                    entityId: list.id,
                    oldValue: list,
                    newValue: updatedList,
                });
                winston.debug("updateList: History entry created for list update");
            } catch (historyErr) {
                winston.error("Failed to create history entry for list update:", historyErr);
            }
        }

        return res.json(updatedList);
    } catch (error) {
        winston.error("Error in updateList:", error);
        return res.status(500).json({ error: "Failed to update list" });
    }
}

/**
 * DELETE /lists/:id
 * Если пользователь является владельцем – удаляет список (и связанные задачи) для всех.
 * Если пользователь не является владельцем – удаляет только запись доступа из UserList.
 */
export async function deleteList(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { privateId } = req.query;

        if (!privateId || !id) {
            return res.status(400).json({ error: "Missing privateId or list ID" });
        }

        // Находим пользователя по privateId
        const user = await prisma.user.findUnique({
            where: { privateId: String(privateId) },
        });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Находим список
        const list = await prisma.list.findUnique({
            where: { id: Number(id) },
        });
        if (!list) {
            return res.status(404).json({ error: "List not found" });
        }

        // Проверяем, является ли пользователь владельцем списка
        if (list.userId === user.id) {
            // Владелец списка
            if (list.isDefault) {
                return res.status(400).json({ error: "Cannot delete a default list" });
            }

            // Save list data before deletion
            const oldListData = await prisma.list.findUnique({
                where: { id: list.id },
                include: {
                    tasks: true
                }
            });

            // Выполняем все операции удаления в транзакции
            await prisma.$transaction(async (prisma) => {
                // 1. Удаляем все задачи списка
                await prisma.task.deleteMany({
                    where: { listId: list.id }
                });

                // 2. Удаляем все записи доступа к списку
                await prisma.userList.deleteMany({
                    where: { listId: list.id }
                });

                // 3. Удаляем сам список
                await prisma.list.delete({
                    where: { id: list.id }
                });
            });

            // Add history entry after successful deletion by owner
            await historyService.createHistoryEntry({
                userId: user.id,
                actionType: "DELETE",
                entityType: "LIST",
                entityId: list.id,
                oldValue: oldListData,
            });
        } else {
            // Не владелец списка - удаляем только запись доступа
            const userListRecord = await prisma.userList.findFirst({
                where: {
                    userId: user.id,
                    listId: list.id
                }
            });

            if (!userListRecord) {
                return res.status(404).json({ error: "Access record not found" });
            }

            await prisma.userList.delete({
                where: { id: userListRecord.id }
            });

            // Add history entry after removing access by non-owner
            await historyService.createHistoryEntry({
                userId: user.id,
                actionType: "UPDATE",
                entityType: "LIST",
                entityId: list.id,
                field: "userAccessRemoved",
                oldValue: userListRecord,
            });
        }

        return res.sendStatus(204);
    } catch (error) {
        winston.error("Error in deleteList:", error);
        return res.status(500).json({ error: "Failed to delete list" });
    }
}

/**
 * POST /lists/updateOrder
 * Для DnD: массив списков [{ id, order }, ...]
 * Обновляем поле order для каждого списка
 */
export async function updateListsOrder(req: Request, res: Response) {
    try {
        const { lists, privateId } = req.body;
        if (!Array.isArray(lists) || !privateId) {
            return res.status(400).json({ error: "Invalid lists data or missing privateId" });
        }

        // Find the user
        const user = await prisma.user.findUnique({
            where: { privateId }
        });
        
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        for (let index = 0; index < lists.length; index++) {
            const { id, order } = lists[index];
            
            // Get previous order before update
            const listBeforeUpdate = await prisma.list.findUnique({
                where: { id: Number(id) }
            });
            
            const previousOrder = listBeforeUpdate ? listBeforeUpdate.order : null;
            
            const updatedList = await prisma.list.update({
                where: { id: Number(id) },
                data: { order: Number(order) },
            });

            // Add history entry for each list order change
            await historyService.createHistoryEntry({
                userId: user.id,
                actionType: "UPDATE",
                entityType: "LIST",
                entityId: updatedList.id,
                field: "order",
                oldValue: previousOrder,
                newValue: updatedList.order,
            });
        }

        winston.info(`updateListsOrder: Updated order for ${lists.length} lists`);
        return res.status(200).json({ success: true });
    } catch (error) {
        winston.error("Error in updateListsOrder:", error);
        return res.status(500).json({ error: "Failed to update lists order" });
    }
}

/**
 * POST /lists/:id/share
 * Генерация ссылки для шаринга списка
 */
export async function generateShareLink(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { privateId } = req.body; // Владельца проверяем по privateId

        if (!privateId) {
            return res.status(400).json({ error: "Missing privateId" });
        }

        const user = await prisma.user.findUnique({
            where: { privateId: String(privateId) },
        });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const list = await prisma.list.findUnique({
            where: { id: Number(id) },
        });
        if (!list || list.userId !== user.id) {
            return res.status(403).json({ error: "Not authorized to share this list" });
        }

        const shareableLink = `share_${nanoid(16)}`; // Генерация уникального идентификатора
        const updatedList = await prisma.list.update({
            where: { id: Number(id) },
            data: { shareableLink },
            // При генерации ссылки возвращаем shareableLink и canEdit
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
            }
        });

        // Add history entry after generating share link
        await historyService.createHistoryEntry({
            userId: user.id,
            actionType: "SHARE",
            entityType: "LIST",
            entityId: updatedList.id,
            field: "shareableLink",
            newValue: shareableLink,
        });

        return res.json({ shareLink: shareableLink, list: updatedList });
    } catch (error) {
        winston.error("Error in generateShareLink:", error);
        return res.status(500).json({ error: "Failed to generate share link" });
    }
}

/**
 * PATCH /lists/:id/share-settings
 * Обновление настроек шаринга (canEdit)
 */
export async function updateShareSettings(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { privateId, canEdit } = req.body;

        if (!privateId) {
            return res.status(400).json({ error: "Missing privateId" });
        }

        const user = await prisma.user.findUnique({
            where: { privateId: String(privateId) },
        });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const list = await prisma.list.findUnique({
            where: { id: Number(id) },
        });
        if (!list || list.userId !== user.id) {
            return res.status(403).json({ error: "Not authorized to update share settings for this list" });
        }

        // Save old canEdit value before updating
        const oldCanEdit = list.canEdit;

        const updatedList = await prisma.list.update({
            where: { id: Number(id) },
            data: {
                canEdit: Boolean(canEdit)
            },
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
            }
        });

        // Add history entry after updating share settings
        await historyService.createHistoryEntry({
            userId: user.id,
            actionType: "UPDATE",
            entityType: "LIST",
            entityId: updatedList.id,
            field: "canEdit",
            oldValue: oldCanEdit,
            newValue: updatedList.canEdit,
        });

        return res.json(updatedList);
    } catch (error) {
        winston.error("Error in updateShareSettings:", error);
        return res.status(500).json({ error: "Failed to update share settings" });
    }
}

/**
 * POST /lists/import
 * Импортирует публичный список для пользователя, предоставляя ему доступ к списку без его дублирования.
 * Оригинальный владелец списка остается неизменным.
 * В теле запроса ожидаются: { privateId, shareableLink }
 */
export async function importPublicList(req: Request, res: Response) {
    try {
        const { privateId, shareableLink } = req.body;
        if (!privateId || !shareableLink) {
            return res.status(400).json({ error: "Missing privateId or shareableLink" });
        }

        // Находим пользователя по privateId
        const user = await prisma.user.findUnique({ where: { privateId } });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Ищем публичный список по shareableLink
        const publicList = await prisma.list.findFirst({ 
            where: { shareableLink },
            select: {
                id: true,
                title: true,
                order: true,
                isDefault: true,
                icon: true,
                shareableLink: true,
                canEdit: true,
                tasks: true
            }
        });
        if (!publicList) {
            return res.status(404).json({ error: "Public list not found" });
        }

        // Проверяем, есть ли уже запись в UserList
        const existingAccess = await prisma.userList.findFirst({
            where: {
                userId: user.id,
                listId: publicList.id,
            }
        });
        if (existingAccess) {
            return res.json({ 
                message: "Access already granted", 
                list: publicList 
            });
        }

        // Создаем запись в UserList
        await prisma.userList.create({
            data: {
                userId: user.id,
                listId: publicList.id,
            }
        });

        // Add history entry after importing the list
        await historyService.createHistoryEntry({
            userId: user.id,
            actionType: "IMPORT",
            entityType: "LIST",
            entityId: publicList.id,
            newValue: publicList,
        });

        return res.status(201).json({ 
            message: "Access granted", 
            list: publicList 
        });
    } catch (error) {
        winston.error("Error in importPublicList:", error);
        return res.status(500).json({ error: "Failed to import public list" });
    }
}