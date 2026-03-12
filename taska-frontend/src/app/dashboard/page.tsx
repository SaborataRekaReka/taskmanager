"use client";

import React, { useCallback, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Footer from "../components/Footer";
import CompletedWidget from "../components/dashboard/CompletedWidget";
import TotalTasksWidget from "../components/dashboard/TotalTasksWidget";
import DeadlinesWidget from "../components/dashboard/DeadlinesWidget";
import EisenhowerMatrix from "../components/dashboard/EisenhowerMatrix";
import HighPriorityProgressWidget from "../components/dashboard/HighPriorityProgressWidget";
import LastWeekActivityWidget from "../components/dashboard/LastWeekActivityWidget";
import LoadDegreeWidget from "../components/dashboard/LoadDegreeWidget";

import useTasks from "../services/hooks/useTasks";
import useUser from "../services/hooks/useUser";
import { useListContext } from "../contexts/ListContext";
import DashboardSkeleton from "../components/dashboard/DashboardSkeleton";
import TaskPopupProvider from "../contexts/TaskPopupContext";
import { useTaskPopup } from "../contexts/TaskPopupContext";
import { useHeaderSection } from "../contexts/HeaderContext";

export default function Dashboard() {
  const router = useRouter();
  const { isPopupOpen } = useTaskPopup();
  const { setSection } = useHeaderSection();

  const pendingNavigationRef = useRef<{ listId: number | string } | null>(null);

  const { user } = useUser();
  const { lists } = useListContext();

  const { tasks = [], loading, error, handleDeleteTask } = useTasks(
    user?.privateId || ""
  );

  // Устанавливаем заголовок через контекст и скрываем фильтры
  useEffect(() => {
    setSection({
      main: "Overview",
      sub: "Dashboard",
      showFilters: false // Указываем, что фильтры нужно скрыть
    });
  }, [setSection]);

  // Пример вычисления статистики
  const taskStats = useMemo(() => {
    const totalCount = tasks.length;
    const completedCount = tasks.filter((t: any) => t.completed).length;

    // Пример: задачи, завершённые сегодня
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const completedToday = tasks.filter((t: any) => {
      if (!t.completed) return false;
      const completedDate = t.completedAt
        ? new Date(t.completedAt)
        : t.updatedAt
        ? new Date(t.updatedAt)
        : null;
      return completedDate && completedDate >= today;
    }).length;

    return { totalCount, completedCount, completedToday };
  }, [tasks]);

  const handleTaskClick = useCallback(
    (taskId: string) => {
      const task = tasks.find((t: any) => t.id === taskId);
      if (task && task.listId) {
        localStorage.setItem("selectedListId", task.listId.toString());
        pendingNavigationRef.current = { listId: task.listId };
      }
    },
    [tasks]
  );

  // Когда попап закрывается, выполняем переход
  useEffect(() => {
    if (!isPopupOpen && pendingNavigationRef.current) {
      setTimeout(() => {
        router.push("/");
        pendingNavigationRef.current = null;
      }, 0);
    }
  }, [isPopupOpen, router]);

  const handleDeleteTasks = useCallback(
    async (taskIds: string[]) => {
      if (!user?.privateId) return;
      try {
        await Promise.all(taskIds.map((id) => handleDeleteTask(id)));
      } catch (err) {
        console.error("Error deleting tasks:", err);
      }
    },
    [handleDeleteTask, user?.privateId]
  );

  if (error) {
    return (
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-6">
          <h1 className="text-2xl font-semibold mb-6">Dashboard</h1>
          <div className="bg-white p-8 rounded-xl shadow-sm">
            <h2 className="text-xl font-medium text-gray-800 mb-4">
              Could not load tasks
            </h2>
            <p className="text-gray-600 mb-6">{error.message}</p>
            <button
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <TaskPopupProvider>
        <main className="flex-1 p-6">
          <h1 className="text-2xl font-semibold mb-6">Dashboard</h1>

          {loading ? (
            <DashboardSkeleton />
          ) : (
            <div className="grid grid-cols-12 gap-6">
              {/* Левая часть (4 колонки, высота 2 строки) */}
              <div className="row-span-2 col-span-4 grid grid-cols-4 gap-6">
                {/* Верх: Completed + Total */}
                <div className="col-span-2">
                  <CompletedWidget
                    completedCount={taskStats.completedCount}
                    completedToday={taskStats.completedToday}
                  />
                </div>
                <div className="col-span-2">
                  <TotalTasksWidget totalCount={taskStats.totalCount} />
                </div>
                {/* Нижняя строка: LastWeekActivity */}
                <LastWeekActivityWidget
                  privateId={user?.privateId || ""}
                  className="col-span-4"
                />
              </div>

              {/* Матрица (3 колонки, высота 2 строки = 300px) */}
              <EisenhowerMatrix
                tasks={tasks}
                onTaskClick={handleTaskClick}
                onTasksDelete={handleDeleteTasks}
                className="row-span-2 col-span-3 h-[300px]"
              />

              {/* Новый виджет (2 колонки, 2 строки = 300px), 
                  идёт в том же "ряду", что Deadlines (пока Deadlines ниже). 
                  => Будет на одной линии с Эйзенхауэром и Deadlines */}
              <div className="row-span-2 col-span-2 h-[300px]">
              <LoadDegreeWidget
                tasks={tasks}
                className="col-span-2 row-span-2 h-[300px]"
              />
              </div>

              {/* Далее 3 колонки: Deadlines и HighPriority (по одной строке) */}
              <div className="col-span-3">
                <DeadlinesWidget tasks={tasks} />
              </div>
              <div className="col-span-3">
                <HighPriorityProgressWidget tasks={tasks} />
              </div>
            </div>
          )}
        </main>
      </TaskPopupProvider>

      <Footer />
    </div>
  );
}
