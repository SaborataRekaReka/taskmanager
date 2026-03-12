import { Request, Response } from "express";
import prisma from "../db.js";
import winston from "winston";
import { nanoid } from "nanoid";

/**
 * POST /public/tasks
 *
 * Создаёт задачу для пользователя, у которого publicId = переданному значению.
 * Если publicId является privateId другого пользователя, задача назначается этому пользователю.
 * По умолчанию задача создаётся в списке "Incoming".
 */
export async function createPublicTask(req: Request, res: Response) {
  try {
    winston.info(
      `createPublicTask: Received request body: ${JSON.stringify(req.body)}`
    );
    const { publicId, title, description, priority, deadline } = req.body;

    if (!publicId || !title) {
      winston.error(
        "createPublicTask: Missing publicId or title in request body"
      );
      return res.status(400).json({ error: "Missing publicId or title" });
    }

    // Проверяем, не является ли publicId на самом деле privateId другого пользователя
    winston.info(
      `createPublicTask: Searching for user with publicId or privateId: ${publicId}`
    );
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ publicId }, { privateId: publicId }],
      },
    });

    // Если пользователь не найден, создаём нового
    if (!user) {
      winston.info(
        `createPublicTask: No user found with publicId: ${publicId}. Creating new user.`
      );
      user = await prisma.user.create({
        data: {
          publicId,
          privateId: `priv_${nanoid(10)}`, // Генерируем privateId
          createdAt: new Date(),
        },
      });
      winston.info(
        `createPublicTask: New user created with publicId: ${publicId} and privateId: ${user.privateId}`
      );
    } else {
      winston.info(
        `createPublicTask: Found user with publicId: ${user.publicId} and privateId: ${user.privateId}`
      );
    }

    // Находим или создаём у пользователя список «Incoming» (по полю title)
    let incomingList = await prisma.list.findFirst({
      where: {
        title: "Incoming",
        userId: user.id,
      },
    });

    if (!incomingList) {
      incomingList = await prisma.list.create({
        data: {
          title: "Incoming",
          userId: user.id,
          // При необходимости можно установить и другие поля (order, isDefault и т.п.)
        },
      });
      winston.info(
        `createPublicTask: Created 'Incoming' list for userId: ${user.id}`
      );
    }

    // Создаём задачу, привязанную к этому пользователю и к листу "Incoming"
    const newTask = await prisma.task.create({
      data: {
        title,
        description,
        priority,
        deadline: deadline ? new Date(deadline) : null,
        userId: user.id,
        listId: incomingList.id, // <-- Привязка к "Incoming"
      },
    });

    winston.info(
      `createPublicTask: Task created for userId: ${user.id}, publicId: ${publicId}, taskId: ${newTask.id}`
    );

    return res
      .status(201)
      .json({ task: newTask, privateId: user.privateId, publicId: user.publicId });
  } catch (err) {
    winston.error("createPublicTask: Error occurred:", err);
    return res.status(500).json({ error: "Failed to create a public task" });
  }
}
