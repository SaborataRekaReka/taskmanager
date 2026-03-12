import { Request, Response } from "express";
import prisma from "../db.js";
import winston from "winston";
import { nanoid } from "nanoid";

// Новый endpoint для проверки или создания пользователя
export async function checkOrCreateUser(req: Request, res: Response) {
  try {
    let { privateId, publicId } = req.body;

    winston.info(`checkOrCreateUser: Received request with privateId=${privateId} publicId=${publicId}`);

    // Если privateId не передан (например, новый пользователь)
    if (!privateId) {
      winston.info("checkOrCreateUser: No privateId found in request, generating new user...");

      // Генерируем уникальные ID
      privateId = `priv_${nanoid(10)}`;
      publicId = `pub_${nanoid(10)}`;

      // Создаем нового пользователя в БД
      const newUser = await prisma.user.create({
        data: { privateId, publicId },
      });

      winston.info(`checkOrCreateUser: New user created with privateId=${newUser.privateId}, publicId=${newUser.publicId}`);

      // После создания пользователя создаём три дефолтных списка
      await prisma.list.createMany({
        data: [
          { userId: newUser.id, title: "Personal", order: 100, isDefault: true },
          { userId: newUser.id, title: "Work", order: 101, isDefault: true },
          { userId: newUser.id, title: "Incoming", order: 102, isDefault: true },
        ],
      });

      return res.status(201).json({
        privateId: newUser.privateId,
        publicId: newUser.publicId,
      });
    }

    // Если privateId передан, ищем существующего пользователя
    let user = await prisma.user.findUnique({
      where: { privateId },
    });

    if (!user) {
      winston.warn(`checkOrCreateUser: User with privateId=${privateId} not found in database!`);
      return res.status(404).json({ error: "User not found" });
    }

    winston.info(`checkOrCreateUser: Found existing user privateId=${user.privateId} publicId=${user.publicId}`);

    return res.status(200).json({
      privateId: user.privateId,
      publicId: user.publicId,
    });
  } catch (err) {
    winston.error("checkOrCreateUser: Error occurred:", err);
    return res.status(500).json({ error: "Failed to check or create user" });
  }
}

// Получение пользователя по publicId
export async function getUserByPublicId(req: Request, res: Response) {
  const { publicId } = req.params;
  try {
    winston.info(`getUserByPublicId: Searching for user with publicId: ${publicId}`);
    const user = await prisma.user.findUnique({
      where: { publicId },
    });
    if (!user) {
      winston.error(`getUserByPublicId: No user found with publicId: ${publicId}`);
      return res.status(404).json({ error: "User not found" });
    }
    winston.info(`getUserByPublicId: Found user with publicId: ${publicId}, privateId: ${user.privateId}`);
    return res.json({ privateId: user.privateId });
  } catch (err) {
    winston.error("getUserByPublicId: Error occurred:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// Получение пользователя по privateId
export async function getUserByPrivateId(req: Request, res: Response) {
  const { privateId } = req.params;
  try {
    winston.info(`getUserByPrivateId: Searching for user with privateId: ${privateId}`);
    const user = await prisma.user.findUnique({
      where: { privateId },
    });
    if (!user) {
      winston.error(`getUserByPrivateId: No user found with privateId: ${privateId}`);
      return res.status(404).json({ error: "User not found" });
    }
    winston.info(`getUserByPrivateId: Found user with privateId: ${privateId}, publicId: ${user.publicId}`);
    return res.json({ publicId: user.publicId });
  } catch (err) {
    winston.error("getUserByPrivateId: Error occurred:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// Получение текущего пользователя (защищенный эндпоинт)
export async function getCurrentUser(req: Request, res: Response) {
  const userId = req.userId; // Получаем userId из `authMiddleware`

  if (!userId) {
    winston.error("getCurrentUser: Unauthorized request");
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    winston.info(`getCurrentUser: Fetching user with ID: ${userId}`);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        avatar: true, // Отправляем аватарку
      },
    });

    if (!user) {
      winston.error(`getCurrentUser: User with ID ${userId} not found`);
      return res.status(404).json({ success: false, message: "User not found" });
    }

    winston.info(`getCurrentUser: Found user ${user.email}`);
    return res.json({ success: true, user });
  } catch (err) {
    winston.error("getCurrentUser: Error occurred:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
}
