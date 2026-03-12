"use client";

import React, {
  useState,
  useEffect,
  useContext,
  useCallback,
  createContext
} from "react";
import { usePathname } from "next/navigation";

import { ListProvider } from "./contexts/ListContext";
import { SidebarProvider } from "./contexts/SidebarContext";
import TaskPopupProvider from "./contexts/TaskPopupContext";
import { SelectedListProvider } from "./contexts/SelectedListContext";
import { HeaderProvider } from "./contexts/HeaderContext";
import { TaskFilterProvider } from "./contexts/TaskFilterContext";
import useUser from "./services/hooks/useUser";
import useLists from "./services/hooks/useLists";
import { usePersistentTasks } from "./contexts/PersistentTasksContext";

import Sidebar from "./components/sidebar/Sidebar";
import Header from "./components/Header";
import { copyToClipboard } from "../utils/clipboard";

// Share Link Context for tooltip functionality
interface IShareLinkContext {
  handleShareLink: () => Promise<void>;
  showTooltip: boolean;
}

const ShareLinkContext = createContext<IShareLinkContext | undefined>(undefined);

export function useShareLink() {
  const context = useContext(ShareLinkContext);
  if (!context) {
    throw new Error("useShareLink must be used within ShareLinkProvider");
  }
  return context;
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const pathname = usePathname();

  // Load lists for Sidebar component
  const { lists } = useLists(user?.privateId || "");
  
  // Get tasks from context
  const { 
    handleAddTask,
    newTaskTitle, 
    setNewTaskTitle, 
    setSelectedFilter 
  } = usePersistentTasks();

  // Tooltip state for "Link copied!"
  const [showTooltip, setShowTooltip] = useState(false);

  // Determine current section based on URL
  const [selectedSection, setSelectedSection] = useState<"dashboard"|"myday"|"lists"|null>(null);

  useEffect(() => {
    if (pathname === "/dashboard") {
      setSelectedSection("dashboard");
    } else if (pathname === "/myday") {
      setSelectedSection("myday");
    } else if (pathname.startsWith("/lists/")) {
      setSelectedSection("lists");
    } else {
      setSelectedSection(null);
    }
  }, [pathname]);

  // Share link functionality
  const handleShareLink = useCallback(async () => {
    if (!user?.publicId) {
      console.error("У пользователя нет publicId, нечего копировать");
      return;
    }
    const baseUrl = window.location.origin;
    const linkToCopy = `${baseUrl}?sharedId=${user.publicId}`;
    const success = await copyToClipboard(linkToCopy);
    if (success) {
      setShowTooltip(true);
      setTimeout(() => setShowTooltip(false), 1500);
    } else {
      console.error("Не удалось скопировать ссылку");
    }
  }, [user?.publicId]);

  // List selection state for sidebar
  const [selectedListId, setSelectedListId] = useState<string | null>(null);

  // Sidebar list selection handler
  const handleListSelect = (id: number) => {
    if (id === -1) {
      setSelectedListId(null);
    } else {
      setSelectedListId(id.toString());
    }
  };

  // Dashboard selection handler
  const handleDashboardSelect = () => {
    setSelectedSection("dashboard");
  };

  // Update to restore filter type when component mounts
  useEffect(() => {
    if (selectedListId) {
      setSelectedFilter("BY_LIST");
    }
  }, [selectedListId, setSelectedFilter]);

  // Add task handler
  const onAddTask = () => {
    if (newTaskTitle.trim()) {
      handleAddTask(newTaskTitle);
    }
  };

  // Current list name for header display
  const [currentListName, setCurrentListName] = useState<string>("");

  // Update list name when selected list changes
  useEffect(() => {
    if (selectedListId && lists.length > 0) {
      const list = lists.find(l => l.id.toString() === selectedListId);
      if (list) {
        setCurrentListName(list.title);
      }
    } else {
      setCurrentListName("");
    }
  }, [selectedListId, lists]);

  return (
    <ShareLinkContext.Provider value={{ handleShareLink, showTooltip }}>
      <ListProvider>
        <SidebarProvider>
          <TaskPopupProvider>
            <SelectedListProvider>
              <HeaderProvider>
                <TaskFilterProvider>
                  <div className="min-h-screen flex bg-[#F6F6F6]">
                    {/* Sidebar for navigation */}
                    <Sidebar
                      onListSelect={handleListSelect}
                      selectedListId={selectedListId}
                      selectedSection={selectedSection}
                      onDashboardSelect={handleDashboardSelect}
                      lists={lists}
                    />
                    <div className="flex-1 flex flex-col">
                      {/* Header */}
                      <Header
                        handleSendTask={() => {}}
                        handleShareLink={handleShareLink}
                        showTooltip={showTooltip}
                        currentListName={currentListName}
                        newTaskTitle={newTaskTitle}
                        setNewTaskTitle={setNewTaskTitle}
                        onAddTask={onAddTask}
                      />

                      {/* Main content */}
                      {children}
                    </div>
                  </div>
                </TaskFilterProvider>
              </HeaderProvider>
            </SelectedListProvider>
          </TaskPopupProvider>
        </SidebarProvider>
      </ListProvider>
    </ShareLinkContext.Provider>
  );
}
