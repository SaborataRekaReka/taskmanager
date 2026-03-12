import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { nanoid } from "nanoid";

const prisma = new PrismaClient();

// Логин пользователя
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email и пароль обязательны" });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ success: false, message: "Неверный email или пароль" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: "Неверный email или пароль" });
    }

    const token = crypto.randomBytes(16).toString("hex");

    await prisma.user.update({
      where: { id: user.id },
      data: { token },
    });

    return res.status(200).json({ success: true, token });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Внутренняя ошибка сервера" });
  }
};

// Регистрация пользователя
export const register = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email и пароль обязательны" });
  }

  try {
    // Проверяем, есть ли уже пользователь с таким email
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Пользователь с таким email уже существует" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const token = crypto.randomBytes(16).toString("hex");

    // Генерируем privateId и publicId
    const privateId = `priv_${nanoid(10)}`;
    const publicId = `pub_${nanoid(10)}`;

    // Создаём нового пользователя
    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        token,
        privateId,
        publicId,
        avatar: `https://api.dicebear.com/6.x/bottts/svg?seed=${crypto.randomBytes(8).toString("hex")}`,
      },
    });

    // После создания пользователя, сразу же создаём три дефолтных списка
    await prisma.list.createMany({
      data: [
        { userId: newUser.id, title: "Personal", order: 100, isDefault: true },
        { userId: newUser.id, title: "Work", order: 101, isDefault: true },
        { userId: newUser.id, title: "Incoming", order: 102, isDefault: true },
      ],
    });

    return res.status(201).json({
      success: true,
      message: "Пользователь успешно зарегистрирован",
      token,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Внутренняя ошибка сервера" });
  }
};
