import express from "express";
import cors from "cors";
import winston from "winston";
import tasksRoutes from "./routes/tasksRoutes.js";
import publicTasksRoutes from "./routes/publicTasksRoutes.js";
import usersRoutes from "./routes/usersRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import listsRoutes from "./routes/listsRoutes.js"; // <-- Импорт нового файла с роутами
import publicListsRoutes from "./routes/publicListsRoutes.js";
import historyRoutes from './routes/historyRoutes.js';

// Создаём логгер
const logger = winston.createLogger({
  level: "info",
  transports: [new winston.transports.Console()],
  format: winston.format.simple(),
});

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json());

// Логируем стартовое сообщение
logger.info("Initializing Express app...");

// Роутер для /tasks (частные задачи)
app.use("/tasks", tasksRoutes);

// Роутер для /public/tasks (публичное добавление задачи)
app.use("/public/tasks", publicTasksRoutes);

// Роутер для /auth (авторизация)
app.use("/auth", authRoutes);

// Роутер для /users
app.use("/users", usersRoutes);

// Роутер для /lists (новая сущность "List")
app.use("/lists", listsRoutes);

// Корневой эндпоинт
app.get("/", (req, res) => {
  logger.info("Root endpoint called");
  res.send("Taska backend is running!");
});

app.use("/public-lists", publicListsRoutes);

// Подключение истории
app.use('/history', historyRoutes);
app.use('/api/history', historyRoutes);

export default app;
