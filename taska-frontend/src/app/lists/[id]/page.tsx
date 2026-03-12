"use client";

import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import TaskList from "../../components/task/TaskList";
import Footer from "../../components/Footer";
import useUser from "../../services/hooks/useUser";
import useLists from "../../services/hooks/useLists";
import { useListContext } from "../../contexts/ListContext";
import { useFilterContext } from "../../components/Filter";
import { useHeaderSection } from "../../contexts/HeaderContext";
import { usePersistentTasks } from "../../contexts/PersistentTasksContext";
import { useTaskFilter } from "../../contexts/TaskFilterContext";
import { slugify } from "../../../utils/slugify";

// Utility function to normalize and encode/decode slugs
const normalizeSlug = (slug: string): string => {
  try {
    return decodeURIComponent(slug);
  } catch (e) {
    return slug;
  }
};

export default function ListPage() {
  const params = useParams();
  const rawSlug = params.id as string;
  const slug = normalizeSlug(rawSlug);
  
  const { user } = useUser();
  const { lists } = useLists(user?.privateId || "");
  const { selectList, getListIdBySlug } = useListContext();
  const { setFilter } = useFilterContext();
  const { setSection } = useHeaderSection();
  
  // Get global search state
  const { searchQuery, setSearchQuery } = usePersistentTasks();
  
  // Reset any task filter context when navigating to a list page
  const { resetFilters } = useTaskFilter();
  
  useEffect(() => {
    // Explicitly reset filters when viewing a list page
    resetFilters();
  }, [resetFilters]);
  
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
    listNameCache,
  } = usePersistentTasks();
  
  // Resolved list data
  const [resolvedListId, setResolvedListId] = useState<string | null>(null);
  const [cachedListTitle, setCachedListTitle] = useState<string | null>(null);

  // Enhanced effect with slugify for proper matching
  useEffect(() => {
    if (!slug || lists.length === 0) return;

    // Try direct lookup first
    let listId = getListIdBySlug(slug);
    
    if (!listId) {
      // Try exact match with slugify function
      const slugMatch = lists.find(list => slugify(list.title) === slug);
      
      if (slugMatch) {
        listId = slugMatch.id.toString();
      } else {
        // If still not found, try other heuristic matches as before
        const matchingList = lists.find(list => {
          const normalizedTitle = list.title.toLowerCase().trim();
          const normalizedSlug = slug.toLowerCase().trim();
          return normalizedTitle === normalizedSlug || 
                 normalizedTitle.includes(normalizedSlug) ||
                 normalizedSlug.includes(normalizedTitle);
        });
        
        if (matchingList) {
          listId = matchingList.id.toString();
        }
      }
    }

    if (listId) {
      setResolvedListId(listId);
      
      // Find and cache the list title
      const foundList = lists.find(list => list.id.toString() === listId);
      if (foundList && foundList.title) {
        setCachedListTitle(foundList.title);
      }
      
      // Tell sidebar about selected list (actual navigation, not filtering)
      selectList(listId, false);
    }
  }, [slug, lists, getListIdBySlug, selectList]);
  
  // Update section header
  const currentList = lists.find(list => list.id.toString() === resolvedListId);
  const effectiveListTitle = currentList?.title || cachedListTitle || "Loading...";
  
  useEffect(() => {
    if (effectiveListTitle && effectiveListTitle !== "Loading...") {
      setSection({
        main: "Lists",
        sub: effectiveListTitle
      });
    }
  }, [effectiveListTitle, setSection]);

  // Filter tasks to show only those in the current list
  const displayTasks = React.useMemo(() => {
    if (!resolvedListId) return [];
    
    let filteredList = tasks.filter(task => task.listId?.toString() === resolvedListId);
    
    // Apply search filter if there's a search query
    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filteredList = filteredList.filter(task => 
        task.title.toLowerCase().includes(query)
      );
    }
    
    return filteredList;
  }, [tasks, resolvedListId, searchQuery]);

  return (
    <>
      <div className="px-6 pt-4 flex-1 flex flex-col">
        <TaskList
          tasks={displayTasks}
          loading={loading || !resolvedListId}
          error={error}
          handleToggleTask={handleToggleTask}
          handleDeleteTask={handleDeleteTask}
          handleUpdateTitle={handleUpdateTitle}
          availableLists={lists}
          handleUpdateTaskListId={handleUpdateTaskListId}
          searchQuery={searchQuery}
          selectedListId={resolvedListId}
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
