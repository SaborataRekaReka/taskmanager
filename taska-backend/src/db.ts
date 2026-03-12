import { PrismaClient } from '@prisma/client';
import winston from 'winston';

const prisma = new PrismaClient();

// Уберём прослушку, чтобы не было ошибки TS
// prisma.$on('beforeExit', async () => {
//   winston.info('Prisma is disconnecting from the database...');
// });

export default prisma;
