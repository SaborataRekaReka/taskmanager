import React, { useRef, useState, useEffect, useCallback, memo } from 'react';
import { BarChart, Bar, XAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts';
import { motion } from 'framer-motion';
import { FullTask } from '../../types/Task';

interface DeadlinesWidgetProps {
  tasks: FullTask[];
  className?: string;
}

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
          {count} deadline{count !== 1 ? 's' : ''}
        </p>
      </motion.div>
    );
  }
  return null;
};

const getBarColor = (count: number) => {
  if (count === 0) return '#CFD4D9';
  if (count > 3) return '#C0898E';
  if (count === 2) return '#6E757C';
  return '#61AA88';
};

const renderCustomBar = (props: any) => {
  const { x, y, width, height, value } = props;
  if (value === 0) {
    const circleRadius = 3;
    return (
      <circle 
        cx={x + width / 2} 
        cy={y + height - circleRadius}
        r={circleRadius} 
        fill="#CFD4D9" 
      />
    );
  }
  const radius = 3;
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={radius}
      ry={radius}
      fill={getBarColor(value)}
    />
  );
};

function DeadlinesWidget({ tasks, className }: DeadlinesWidgetProps) {
  const chartRef = useRef<HTMLDivElement>(null);

  // Для «обычного» drag-scroll
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Для автопрокрутки за пределами
  const [mouseX, setMouseX] = useState<number | null>(null);
  const requestRef = useRef<number | null>(null);

  const [barData, setBarData] = useState<Array<{ date: string; count: number; fullDate: string }>>([]);
  const [averageDeadlines, setAverageDeadlines] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const [visibleDays, setVisibleDays] = useState(14);
  const [totalDays, setTotalDays] = useState(60); 

  useEffect(() => {
    if (!tasks.length) {
      setBarData([]);
      setAverageDeadlines(0);
      return;
    }

    const datesMap = new Map<string, number>();
    const today = new Date();

    for (let i = 0; i < totalDays; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateKey = date.toISOString().split('T')[0];
      datesMap.set(dateKey, 0);
    }

    tasks.forEach(task => {
      if (task.deadline) {
        const deadlineDate = task.deadline.split('T')[0];
        if (datesMap.has(deadlineDate)) {
          datesMap.set(deadlineDate, (datesMap.get(deadlineDate) || 0) + 1);
        }
      }
    });

    const chartData = Array.from(datesMap.entries()).map(([date, count]) => {
      const dateObj = new Date(date);
      const day = dateObj.getDate();
      return {
        date: day.toString(),
        fullDate: date,
        count: count,
      };
    });

    setBarData(chartData);

    const totalDeadlines = chartData.reduce((sum, item) => sum + item.count, 0);
    setAverageDeadlines(chartData.length ? totalDeadlines / chartData.length : 0);
  }, [tasks, totalDays]);

  useEffect(() => {
    const checkScrollable = () => {
      if (chartRef.current) {
        const isScrollable = chartRef.current.scrollWidth > chartRef.current.clientWidth;
        setCanScroll(isScrollable);
      }
    };
    setTimeout(checkScrollable, 100);
    window.addEventListener('resize', checkScrollable);
    return () => window.removeEventListener('resize', checkScrollable);
  }, [barData]);

  // Функция автопрокрутки (имитация поведения Figma):
  const autoScroll = useCallback(() => {
    if (!isDragging || !chartRef.current || mouseX === null) return;

    const container = chartRef.current;
    const rect = container.getBoundingClientRect();
    const leftBoundary = rect.left;
    const rightBoundary = rect.right;

    // Насколько далеко ушли за границы
    const scrollSpeed = 5; // базовая скорость, можно менять

    if (mouseX < leftBoundary) {
      // Скролл влево
      const distance = leftBoundary - mouseX;
      container.scrollLeft -= scrollSpeed * (distance / 50); 
    } else if (mouseX > rightBoundary) {
      // Скролл вправо
      const distance = mouseX - rightBoundary;
      container.scrollLeft += scrollSpeed * (distance / 50);
    }

    // Продолжаем, пока зажата мышь
    requestRef.current = requestAnimationFrame(autoScroll);
  }, [isDragging, mouseX]);

  // Запускаем / останавливаем автопрокрутку 
  useEffect(() => {
    if (isDragging) {
      requestRef.current = requestAnimationFrame(autoScroll);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = null;
    }
  }, [isDragging, autoScroll]);

  // === ОБРАБОТЧИКИ МЫШИ ===
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!chartRef.current) return;

    setIsDragging(true);
    setStartX(e.clientX);
    setScrollLeft(chartRef.current.scrollLeft);

    // Ставим «ловушку» на window, чтобы можно было увести курсор за границы
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    setMouseX(e.clientX);
    if (!isDragging || !chartRef.current) return;

    const dist = e.clientX - startX;
    chartRef.current.scrollLeft = scrollLeft - dist;
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setMouseX(null);
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };

  // === ОБРАБОТЧИКИ ТАЧ-СОБЫТИЙ (МОБИЛЬНЫЙ ДРАГ) ===
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!chartRef.current || e.touches.length !== 1) return;

    setIsDragging(true);
    setStartX(e.touches[0].clientX);
    setScrollLeft(chartRef.current.scrollLeft);

    // Можно аналогично поставить ловушки на document для touchmove/touchend,
    // но React обычно позволяет обрабатывать их на элементе
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !chartRef.current || e.touches.length !== 1) return;

    const x = e.touches[0].clientX;
    setMouseX(x);
    const dist = x - startX;
    chartRef.current.scrollLeft = scrollLeft - dist;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setMouseX(null);
  };

  return (
    <div
      className={`bg-white rounded-xl shadow-sm p-4 relative ${className || 'col-span-3 h-[138px]'}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <h2 className="text-xs text-gray-500">Deadlines</h2>

      <div
        ref={chartRef}
        className="mt-1 h-[calc(100%-20px)] overflow-x-auto"
        style={{
          cursor: isDragging ? 'grabbing' : 'grab',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="h-full"
          style={{ width: `${Math.max(barData.length * 14, 800)}px` }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
              maxBarSize={10}
              barGap={2}
              barCategoryGap={4}
            >
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={false}
                hide={true}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={false}
                wrapperStyle={{ outline: 'none' }}
              />
              <Bar
                dataKey="count"
                barSize={6}
                animationBegin={0}
                animationDuration={800}
                animationEasing="ease-out"
                isAnimationActive={true}
                shape={renderCustomBar}
              >
                {barData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.count)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <style jsx>{`
        div::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}

export default memo(DeadlinesWidget);
