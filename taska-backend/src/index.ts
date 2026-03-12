import winston from 'winston';

// Настройка winston: добавляем транспорт консоли с форматированием
winston.configure({
  level: 'info',
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

import app from './app.js'; // Добавляем расширение `.js` для ESM

const PORT = process.env.PORT || 3001; // <-- ставим 3001

app.listen(PORT, () => {
  winston.info(`Server is running on port ${PORT}`);
});
