"use client";

import { useParams, usePathname } from "next/navigation";
import React, { useState, useEffect, useRef } from "react";
import TaskList from "../../components/task/TaskList";
import Footer from "../../components/Footer";
import useUser from "../../services/hooks/useUser";
import useLists from "../../services/hooks/useLists";
import { useListContext } from "../../contexts/ListContext";
import { useFilterContext } from "../../components/Filter";
import { useHeaderSection } from "../../contexts/HeaderContext";
import { usePersistentTasks } from "../../contexts/PersistentTasksContext";
import { useTaskFilter } from "../../contexts/TaskFilterContext";

export default function TaskSlugPage() {
  const params = useParams();
  const slug = params.slug as string;
  const pathname = usePathname();
  
  // Basic hooks for data
  const { user } = useUser();
  const { lists } = useLists(user?.privateId || "");
  const { setFilter } = useFilterContext();
  const { setSection } = useHeaderSection();
  
  // Get tasks and methods from the context
  const {
    tasks,
    loading,
    error,
    handleToggleTask,
    handleDeleteTask,
    handleUpdateTitle,
    handleUpdateTaskListId,
    handleUpdateTaskDeadline,
    handleUpdateTaskPriority,
    setTasks,
    subtasks,
    loadSubtasks,
    handleAddSubtask,
    handleToggleSubtask,
    searchQuery,
    setSearchQuery,
    filteredTasks
  } = usePersistentTasks();

  // Use task filter context
  const { filterListId, setFilterListId, resetFilters } = useTaskFilter();
  
  // List name cache for efficiency
  const [listNameCache, setListNameCache] = useState<Record<string, string>>({});
  
  // Add ref to track previous slug
  const prevSlugRef = useRef<string>(slug);

  // Update list name cache when lists change
  useEffect(() => {
    if (lists.length > 0) {
      const newCache: Record<string, string> = {};
      lists.forEach(list => {
        newCache[list.id.toString()] = list.title;
      });
      setListNameCache(newCache);
    }
  }, [lists]);

  // Update the header section based on slug
  useEffect(() => {
    const getPageTitle = () => {
      if (slug === "important") return "Important";
      if (slug === "scheduled") return "Scheduled";
      if (slug === "completed") return "Completed";
      if (slug === "all") return "All Tasks";
      return "Tasks";
    };
    
    setSection({
      main: "Tasks",
      sub: getPageTitle()
    });
  }, [slug, setSection]);

  // Set the appropriate filter based on the slug and reset search/filter states
  useEffect(() => {
    if (prevSlugRef.current !== slug) {
      // Reset search and filter states ONLY if slug actually changed
      setSearchQuery('');
      resetFilters();
      
      if (slug === "important") {
        setFilter("IMPORTANT");
      } else if (slug === "scheduled") {
        setFilter("SCHEDULED");
      } else if (slug === "completed") {
        setFilter("COMPLETED");
      } else if (slug === "all") {
        setFilter("ALL_TASKS");
      }
      
      prevSlugRef.current = slug; // update previous slug
    }
  }, [slug, setFilter, setSearchQuery, resetFilters]);

  // Filter tasks based on both task type (slug) and selected list
  const displayTasks = React.useMemo(() => {
    // Start with base filtering by task type (slug)
    let result = [...tasks];
    
    if (slug === "important") {
      result = result.filter(task => task.priority && task.priority > 2);
    } else if (slug === "scheduled") {
      result = result.filter(task => task.deadline);
    } else if (slug === "completed") {
      result = result.filter(task => task.completed);
    } // For "all" we don't need additional filtering
    
    // Apply search filter if needed
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(task => 
        task.title.toLowerCase().includes(query)
      );
    }
    
    // Then apply list filter if one is selected
    if (filterListId) {
      result = result.filter(task => 
        task.listId?.toString() === filterListId
      );
    }
    
    return result;
  }, [tasks, slug, searchQuery, filterListId]);

  return (
    <>
      <div className="px-6 pt-4 flex-1 flex flex-col">
        <TaskList
          tasks={displayTasks}
          loading={loading}
          error={error}
          handleToggleTask={handleToggleTask}
          handleDeleteTask={handleDeleteTask}
          handleUpdateTitle={handleUpdateTitle}
          availableLists={lists}
          handleUpdateTaskListId={handleUpdateTaskListId}
          searchQuery={searchQuery}
          selectedListId={null}
          totalTasks={displayTasks.length}
          setTasks={setTasks}
          handleUpdateTaskDeadline={handleUpdateTaskDeadline}
          handleUpdateTaskPriority={handleUpdateTaskPriority}
          handleAddSubtask={handleAddSubtask}
          loadSubtasks={loadSubtasks}
          subtasks={subtasks}
          handleToggleSubtask={handleToggleSubtask}
          listNameCache={listNameCache}
        />
      </div>

      <Footer />
    </>
  );
}
