"use client";

import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  // Типы Recharts, если нужно
} from "recharts";
import { motion } from "framer-motion";

/** =====================
 *  1) Описание задачи
 * ==================== */
interface Task {
  id: number | string;
  title: string;
  priority: number;         // 1=Low, 2=Medium, 3=High, 4=Urgent
  deadline?: string | null; // ISO-дата или null
  completed: boolean;
  subTasks?: Task[];        // подзадачи (рекурсивная структура)
}

/** ======================
 *  2) Пропы виджета
 * ====================== */
interface LoadDegreeWidgetProps {
  tasks: Task[];
  className?: string;
}

/** ======================
 *  3) Коэффициенты модели
 * ====================== */
// «Лёгкая» шкала приоритетов + делим итог на 4.
const ALPHA = 1.0;
const BETA  = 1.0;

/** ======================
 *  4) Шкала приоритетов
 * ====================== */
function getPriorityScore(priority: number): number {
  switch (priority) {
    case 1: return 1;  // Low
    case 2: return 2;  // Medium
    case 3: return 3;  // High
    case 4: return 4;  // Urgent
    default: return 2;
  }
}

/** ======================
 *  5) Расчёт дней до дедлайна
 * ====================== */
function daysToDeadline(deadline?: string | null): number | null {
  if (!deadline) return null;
  const now = new Date();
  const dl = new Date(deadline);
  const diff = dl.getTime() - now.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

/** ======================
 *  6) Баллы за дедлайн
 * ====================== */
function getDeadlineScore(deadline?: string | null): number {
  const d = daysToDeadline(deadline);
  if (d == null) return 0;
  if (d < 0) return 4;   // просрочено
  if (d === 0) return 3; // сегодня
  return 1 / (d + 1);    // чем меньше d, тем выше
}

/** ======================
 *  7) Рекурсивный подсчёт
 * ====================== */
function computeTaskLoad(task: Task): number {
  const pScore = getPriorityScore(task.priority);
  const dScore = getDeadlineScore(task.deadline);

  // Собственная часть
  const loadSelf = ALPHA * pScore + BETA * dScore;

  // Подзадачи
  let subs = 0;
  if (task.subTasks && task.subTasks.length) {
    for (const st of task.subTasks) {
      subs += computeTaskLoad(st);
    }
  }

  // Складываем и делим на 4 => «4 раза ослаблен»
  const sum = loadSelf + subs;
  return sum * 0.25; // <-- главный «ослабляющий» фактор
}

/** ======================
 *  8) Сумма нагрузок
 * ====================== */
function computeTotalLoad(tasks: Task[]): number {
  let total = 0;
  for (const t of tasks) {
    total += computeTaskLoad(t);
  }
  return total;
}

/** ======================
 *  9) Раскрасить столбец
 * ====================== */
function getLoadColor(ratio: number): string {
  if (ratio <= 0.4) return "#00cc66"; // зелёный
  if (ratio <= 0.8) return "#ffcc00"; // жёлтый
  return "#ff3300";                  // красный
}

/** ======================
 *  10) Wave-Shape
 * ======================
 * Recharts позволяет задать shape={CustomWaveBar} для <Bar>.
 * Мы рисуем <foreignObject> c HTML-анимацией «волн».
 */
function CustomWaveBar(props: any) {
  const { x, y, width, height, fill } = props;
  // «fill» — это цвет столбца (barColor).
  // Будем использовать этот цвет для wave--front.
  // Для wave--back сделаем чуть темнее через RGBA/HSLA, 
  // либо можно просто fill с некой другой логикой.

  // Вычислим «задний» цвет 
  // (просто уменьшить яркость, например, fill + "aa" → RGBA).
  // Для упрощения: пусть будет fill с 0.7 прозрачностью
  const backColor = fill + "B0"; // hex + B0 (~70% opacity) 
  const frontColor = fill;

  return (
    <g>
      {/* 
        1) Прямоугольник (прозрачный) — 
           Если хотим clickable или Tooltip area (иначе <foreignObject> не всегда ловит события).
      */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="transparent"
      />

      {/* 
        2) foreignObject — внутри него вставляем HTML + CSS waves 
           (Подобно вашему CodePen)
      */}
      <foreignObject 
        x={x}
        y={y}
        width={width}
        height={height} 
      >
        {/* 
          Внутри <foreignObject> пишем div, в котором 
          размещаем 2 волны (wave--back, wave--front) + CSS keyframes
          На height=100% => будет высотой столбца 
          Перевёрнуто по вертикали? 
          - Если хотим, чтоб волна «шла снизу вверх», можно 
            абсолютом прижать снизу. 
        */}
        <div style={{
          position: "relative",
          width: "100%",
          height: "100%",
          overflow: "hidden"
        }}>
          {/* Добавляем встроенные стили c keyframes/классами */}
          <style dangerouslySetInnerHTML={{__html: waveStyles}} />
          
          <div className="wave-container" style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            height: "100%"
          }}>
            {/* wave--back */}
            <div className="wave wave--back" style={{ color: backColor }}>
              <div className="water">
                <svg viewBox="0 0 350 32" preserveAspectRatio="none">
                  <path d="M350,17.32V32H0V17.32C116.56,65.94,175-39.51,350,17.32Z" />
                </svg>
              </div>
              <div className="water">
                <svg viewBox="0 0 350 32" preserveAspectRatio="none">
                  <path d="M350,17.32V32H0V17.32C116.56,65.94,175-39.51,350,17.32Z" />
                </svg>
              </div>
            </div>

            {/* wave--front */}
            <div className="wave wave--front" style={{ color: frontColor }}>
              <div className="water">
                <svg viewBox="0 0 350 32" preserveAspectRatio="none">
                  <path d="M350,17.32V32H0V17.32C116.56,65.94,175-39.51,350,17.32Z" />
                </svg>
              </div>
              <div className="water">
                <svg viewBox="0 0 350 32" preserveAspectRatio="none">
                  <path d="M350,17.32V32H0V17.32C116.56,65.94,175-39.51,350,17.32Z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </foreignObject>
    </g>
  );
}

/**
 * Стили для «волн» — вставим инлайн. 
 * Можно вынести в отдельный .css
 */
const waveStyles = `
.wave-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.wave {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 100%;
  animation: waveAnim 1.5s linear infinite;
}
.wave--front {
  z-index: 2;
  animation-direction: normal;
}
.wave--back {
  z-index: 1;
  animation-direction: reverse;
}
.water {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 80%;
  background: currentColor;
}
.water svg {
  position: absolute;
  width: 100%;
  bottom: 99.9%;
  left: 0;
  right: 0;
  fill: currentColor;
}
.water:first-of-type {
  transform: translate(-100%,0);
}

/* keyframes для колебаний */
@keyframes waveAnim {
  0%   { transform: translate3d(0, 0, 0); }
  50%  { transform: translate3d(50%, 0.2em, 0); }
  100% { transform: translate3d(100%, 0, 0); }
}
`;



/** ======================
 *  11) Основной виджет
 * ====================== */
export default function LoadDegreeWidget({
  tasks,
  className = "",
}: LoadDegreeWidgetProps) {

  // 1) Суммарная нагрузка (рекурсивно, «ослабленная×0.25»)
  const totalLoad = useMemo(() => computeTotalLoad(tasks), [tasks]);

  // 2) maxLoad=10 => 100%
  const maxLoad = Math.max(totalLoad, 10);

  // 3) Данные для Recharts
  const chartData = useMemo(() => {
    const unused = maxLoad - totalLoad;
    return [{
      name: "Load",
      count: totalLoad,
      unused: unused > 0 ? unused : 0,
    }];
  }, [totalLoad, maxLoad]);

  // 4) Раскрасить wave
  const ratio = totalLoad / 10;
  const barColor = getLoadColor(ratio);

  return (
    <div className={`bg-white rounded-xl p-4 shadow-sm text-black ${className}`}>
      <h2 className="text-xs text-gray-500 mb-1">Load degree (Wave style)</h2>

      <div style={{ width: "100%", height: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}
            margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
          >
            {/* patterns/defs для unused */}
            <defs>
              <pattern
                id="diagonalStripes"
                patternUnits="userSpaceOnUse"
                width="3"
                height="3"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6"
                  stroke="#6E757C"
                  strokeWidth="0.4"
                  strokeOpacity="0.5"
                />
              </pattern>
            </defs>

            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis hide />

            {/* Tooltip */}
            <Tooltip
              cursor={false}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const val = payload[0].value as number;
                  const percent = Math.floor((val / 10) * 100);
                  return (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="bg-white p-3 rounded-xl shadow-md"
                    >
                      <p className="text-[14px] font-medium text-[#333333]">
                        Total load: {val.toFixed(2)} / 10 ({percent}%)
                      </p>
                      {val > 10 && (
                        <p className="text-xs text-red-500">
                          Overload!
                        </p>
                      )}
                    </motion.div>
                  );
                }
                return null;
              }}
              wrapperStyle={{ outline: "none" }}
            />

            {/* 
              5) Собственно «заполненная» часть — вместо standard <rect> 
                 используем "shape={CustomWaveBar}" 
            */}
            <Bar
              dataKey="count"
              stackId="load"
              shape={<CustomWaveBar />}
              fill={barColor}
              radius={[4, 4, 0, 0]}
              animationBegin={0}
              animationDuration={400}
            />

            {/* 
              6) Неиспользованная (штриховка) 
                 Можно оставить стандартную форму (rect). 
            */}
            <Bar
              dataKey="unused"
              stackId="load"
              fill="url(#diagonalStripes)"
              radius={[4, 4, 0, 0]}
              animationBegin={0}
              animationDuration={0}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
