import { Request, Response, NextFunction } from "express";
import winston from "winston";
import prisma from "../db.js";

declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export default async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  // Логируем наличие заголовка Authorization
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    winston.error("authMiddleware: No token provided");
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  // Извлекаем токен и логируем его
  const token = authHeader.split(" ")[1];
  winston.info(`authMiddleware: Received token: ${token}`);

  try {
    // Ищем пользователя по токену
    const user = await prisma.user.findFirst({ where: { token } });

    // Логируем результат поиска
    if (!user) {
      winston.error(`authMiddleware: Token not found in database: ${token}`);
      return res.status(401).json({ success: false, message: "Invalid token" });
    }

    winston.info(`authMiddleware: User found with ID: ${user.id}`);

    // Добавляем userId в объект запроса
    req.userId = user.id;
    next();
  } catch (error) {
    winston.error("authMiddleware: Error occurred", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
}
