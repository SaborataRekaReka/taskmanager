import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import crypto from "crypto";

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("password123", 10);

  // Генерация токена
  const token = crypto.randomBytes(16).toString("hex");

  // Проверка наличия пользователя
  const existingUser = await prisma.user.findUnique({
    where: { email: "test@example.com" },
  });

  if (existingUser) {
    console.log("Пользователь с таким email уже существует. Удаляем старого пользователя...");
    await prisma.user.delete({
      where: { email: "test@example.com" },
    });
  }

  // Создание нового пользователя
  await prisma.user.create({
    data: {
      email: "test@example.com",
      passwordHash: hashedPassword,
      token,
    },
  });

  console.log("Test user with token created");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
