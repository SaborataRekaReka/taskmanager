"use client";
import React, { useEffect, useState, useMemo } from "react";
import dayjs from "dayjs";
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  YAxis,
} from "recharts";
import { motion } from "framer-motion";

// Тип записи истории
interface HistoryEntry {
  id: number;
  userId: number;
  actionType: string;
  entityType: string;
  timestamp: string;
}

// Пропы виджета
interface LastWeekActivityWidgetProps {
  privateId: string;
  className?: string;
}

// Для стилизованной всплывающей подсказки (как в DeadlinesWidget)
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const count = payload[0].value;
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white p-3 rounded-xl shadow-md"
      >
        <p className="text-[14px] font-medium text-[#333333]">
          {count} activit{count !== 1 ? "ies" : "y"}
        </p>
      </motion.div>
    );
  }
  return null;
};

// Кастомная отрисовка «чёрной» части (фактическая часть),
// чтобы добавить hover-эффект и скруглённые углы.
const renderActualBar = (props: any) => {
  const { x, y, width, height, fill } = props;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        rx={4}
        ry={4}
        className="transition-colors duration-200 ease-in-out hover:fill-gray-600"
      />
    </g>
  );
};

// Custom component for the striped background part with proper rounded corners
const renderBackgroundBar = (props: any) => {
  const { x, y, width, height } = props;
  const id = `pattern-mask-${x}-${y}`;
  
  return (
    <g>
      {/* Define a clip path with rounded corners */}
      <defs>
        <clipPath id={id}>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            rx={4}
            ry={4}
          />
        </clipPath>
      </defs>
      
      {/* Rectangle with pattern fill, clipped to the rounded shape */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="url(#diagonalStripes)"
        clipPath={`url(#${id})`}
      />
    </g>
  );
};

export default function LastWeekActivityWidget({
  privateId,
  className = "",
}: LastWeekActivityWidgetProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!privateId) return;

    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`/api/history/user/private/${privateId}`);
        if (!res.ok) {
          throw new Error("Failed to fetch history");
        }
        const data = await res.json();
        setHistory(data || []);
      } catch (err: any) {
        setError(err.message || "Error fetching history");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [privateId]);

  // Собираем данные за последние 7 дней
  const chartData = useMemo(() => {
    const today = dayjs().startOf("day");
    const oneWeekAgo = today.subtract(6, "day");

    // Фильтруем записи по диапазону 7 дней
    const filtered = history.filter((entry) => {
      const tsDay = dayjs(entry.timestamp).startOf("day");
      return !tsDay.isBefore(oneWeekAgo) && !tsDay.isAfter(today);
    });

    // Подсчёт кол-ва действий на каждую дату
    const activityMap = new Map<string, number>();
    filtered.forEach((item) => {
      const dateStr = dayjs(item.timestamp).format("YYYY-MM-DD");
      activityMap.set(dateStr, (activityMap.get(dateStr) || 0) + 1);
    });

    // Формируем массив из 7 объектов: [ { dayLabel, count }, ... ]
    const result = [];
    for (let i = 0; i < 7; i++) {
      const d = today.subtract(i, "day");
      const dateKey = d.format("YYYY-MM-DD");
      const weekdayShort = d.format("ddd");
      result.push({
        date: dateKey,
        dayLabel: weekdayShort,
        count: activityMap.get(dateKey) || 0,
      });
    }
    return result.reverse(); // чтобы самый ранний день шёл первым
  }, [history]);

  // Находим максимум, чтобы показать «потенциал»
  const maxVal = useMemo(() => {
    return chartData.reduce((acc, item) => Math.max(acc, item.count), 0);
  }, [chartData]);

  // Дополняем данные полем "unused" = (maxVal - count)
  const stackedData = useMemo(() => {
    return chartData.map((item) => ({
      ...item,
      unused: maxVal - item.count, // та часть, которая остаётся «полосатой»
    }));
  }, [chartData, maxVal]);

  return (
    <div className={`bg-white rounded-xl p-4 shadow-sm text-black h-[138px] ${className}`}>
      <h2 className="text-xs text-gray-500 mb-1">Last week activity</h2>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && <div className="text-sm text-red-500">Error: {error}</div>}

      {!loading && !error && (
        <div style={{ width: "100%", height: "100%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stackedData}
              margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
            >
              <defs>
                {/* Определяем паттерн для штриховки с более яркими линиями */}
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
              
              {/* CartesianGrid component removed */}
              
              <XAxis
                dataKey="dayLabel"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: "0.75rem" }}
              />
              <YAxis hide />
              <Tooltip
                content={<CustomTooltip />}
                cursor={false}
                wrapperStyle={{ outline: "none" }}
              />
              <Bar
                dataKey="count"
                stackId="week"
                fill="#000000"
                shape={renderActualBar}
                radius={[4, 4, 0, 0]}
                animationBegin={0}
                animationDuration={300}
              />
              <Bar
                dataKey="unused"
                stackId="week"
                fill="url(#diagonalStripes)"
                shape={renderBackgroundBar}
                radius={[4, 4, 0, 0]}
                animationBegin={0}
                animationDuration={0}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
