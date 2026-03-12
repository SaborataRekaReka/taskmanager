import React from "react";

type Task = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  fromName?: string | null;
  listId?: number | null;
  deadline?: string | null;
  priority?: number | null; // изменили тип с string на number
};

const TaskDragOverlay = ({ task, listName }: { task: Task; listName: string }) => {
  return (
    <div className="flex items-start justify-between p-4 bg-white border-2 border-gray-400 rounded-[15px] mb-2 shadow-lg opacity-90 pointer-events-none w-full max-w-[98%]">
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={task.completed}
            readOnly
            className="w-5 h-5 text-black border-gray-300 rounded-full focus:ring-black"
          />
          <span className="text-sm">{task.title}</span>
        </div>
        
        <div className="mt-2 text-sm text-gray-300">
          {task.fromName || "Me"} &nbsp;&nbsp; {listName}
          {task.deadline && (
            <>&nbsp;&nbsp; {task.deadline}</>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskDragOverlay;
