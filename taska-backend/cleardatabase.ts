import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearAllTables() {
  try {
    // Удаляем все записи из всех таблиц
    await prisma.user.deleteMany({});
    await prisma.task.deleteMany({});

    console.log('Все таблицы очищены!');
  } catch (error) {
    console.error('Ошибка при очистке таблиц:', error);
  } finally {
    await prisma.$disconnect();
  }
}

clearAllTables();
