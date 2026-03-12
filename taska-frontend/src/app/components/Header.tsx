import { useEffect, useState, useRef } from "react";
import Image from 'next/image';
import { useHeaderSection } from "../contexts/HeaderContext";
import InputTask from "./task/InputTask";
import { usePersistentTasks } from "../contexts/PersistentTasksContext";
import { useTaskFilter } from "../contexts/TaskFilterContext";
import Filters from "./Filters";
import useLists from "../services/hooks/useLists";
import useUser from "../services/hooks/useUser";
import { usePathname } from "next/navigation";

interface HeaderProps {
  handleSendTask: () => void;
  handleShareLink: () => void;
  showTooltip: boolean;
  handleSignIn?: () => void;
  // InputTask props
  newTaskTitle?: string;
  setNewTaskTitle?: (title: string) => void;
  onAddTask?: () => void;
  currentListName?: string;
  // Add direct reference to handleAddTask for debugging if needed
  directHandleAddTask?: (title: string) => Promise<void>;
}

export default function Header({
  handleSendTask,
  handleShareLink,
  showTooltip,
  handleSignIn,
  // InputTask props with defaults
  newTaskTitle = "",
  setNewTaskTitle = () => {},
  onAddTask = () => {},
  currentListName = "",
  directHandleAddTask
}: HeaderProps) {
  // Get section data from context
  const { section } = useHeaderSection();
  
  // Get user and lists for Filters component
  const { user } = useUser();
  const { lists } = useLists(user?.privateId || "");
  
  // Get current pathname to determine if we're on a list page
  const pathname = usePathname();
  const isListPage = pathname?.startsWith('/lists/');
  
  // Get search and filter states from contexts
  const { searchQuery, setSearchQuery, filteredTasks } = usePersistentTasks();
  const { filterListId, setFilterListId } = useTaskFilter();
  
  // Also access the PersistentTasksContext directly for debugging if needed
  const persistentTasks = usePersistentTasks();
  
  // Add enhanced onAddTask handler that logs and ensures proper execution
  const handleAddTaskWrapper = () => {
    console.log("Header inputTask - Adding task:", newTaskTitle);
    
    // Try both the passed handler and context handler to ensure something works
    onAddTask();
    
    // If direct reference was passed, use it as fallback
    if (newTaskTitle.trim() && directHandleAddTask) {
      directHandleAddTask(newTaskTitle);
    }
  };

  // Create a ref to store the last valid section.sub value
  const lastValidSubRef = useRef<string>(section.sub !== "Loading..." ? section.sub : "");
  
  // Store the effective section sub in state
  const [effectiveSub, setEffectiveSub] = useState<string>(
    section.sub !== "Loading..." ? section.sub : lastValidSubRef.current
  );
  
  // Debug the incoming values
  useEffect(() => {
    console.log("Header received from context:", {
      sectionMain: section.main,
      sectionSub: section.sub,
      lastValidSub: lastValidSubRef.current,
      effectiveSub
    });
    
    // Update our last valid value if current is valid
    if (section.sub && section.sub !== "Loading...") {
      lastValidSubRef.current = section.sub;
      setEffectiveSub(section.sub);
    }
  }, [section, effectiveSub]);

  const [userState, setUserState] = useState<{ name?: string; avatar?: string } | null>(null);
  const [showAuthPopup, setShowAuthPopup] = useState<boolean>(false);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");
  const popupRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      fetch("http://localhost:3001/users/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setUserState({ name: data.user.email, avatar: data.user.avatar });
          }
        })
        .catch((err) => {
          console.error("Ошибка загрузки пользователя:", err);
          localStorage.removeItem("token");
        });
    }
  }, []);

  const handleAuthSubmit = async () => {
    setAuthError("");
    if (!email.trim() || !password.trim()) {
      setAuthError("Email и пароль не могут быть пустыми");
      return;
    }

    const url = isRegistering
      ? "http://localhost:3001/auth/register"
      : "http://localhost:3001/auth/login";

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (data.success) {
        localStorage.setItem("token", data.token);
        setShowAuthPopup(false);
        window.location.reload();
      } else {
        setAuthError(data.message);
      }
    } catch {
      setAuthError("Ошибка запроса, попробуйте позже");
    }
  };

  const handleClosePopup = () => {
    setShowAuthPopup(false);
  };

  const handleOutsideClick = (e: MouseEvent) => {
    if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
      setShowAuthPopup(false);
    }
  };

  useEffect(() => {
    if (showAuthPopup) {
      document.addEventListener("click", handleOutsideClick);
    } else {
      document.removeEventListener("click", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, [showAuthPopup]);

  return (
    <>
      <header className="w-full flex justify-between items-center px-6 pt-6">
        {/* Breadcrumbs with adjusted sizes */}
        <div className="flex items-center gap-2">
          <div className="flex items-center text-gray-400">
            <Image
              src={section.main === 'Overview' ? '/dashboard.svg' : '/list.svg'}
              alt={`${section.main} Section`}
              width={15}
              height={15}
              className="w-[15px] h-[15px] mt-0.5"
            />
            <span className="ml-1.5 text-xs">{section.main}</span>
          </div>
          
          <div className="flex items-center">
            <Image
              src="/chevron-right.svg"
              alt="Chevron"
              width={12}
              height={12}
              className="mx-1.5 w-3 h-3 text-gray-400"
            />
            {/* Use the last valid value instead of "Loading..." */}
            <span className="text-xs text-gray-900">
              {section.sub !== "Loading..." ? section.sub : effectiveSub || ""}
            </span>
          </div>
        </div>

        {/* Existing header content */}
        <div className="flex gap-3">
          {/* Send Task button */}
          <button
            onClick={handleSendTask}
            className="h-10 px-4 text-sm text-gray-900 font-medium
              border border-gray-200 rounded-xl
              hover:border-gray-400 transition-colors"
          >
            Send Task
          </button>

          {/* Share Link button */}
          <div className="relative">
            <button
              onClick={handleShareLink}
              className="h-10 px-4 text-sm text-white font-medium
                bg-black rounded-xl
                hover:bg-gray-900 transition-colors"
            >
              Share Link
            </button>
            {showTooltip && (
              <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 
                bg-white px-3 py-1 text-sm text-gray-900
                rounded-xl shadow-lg border border-gray-200">
                Link copied!
              </div>
            )}
          </div>

          {/* User section */}
          {userState ? (
            <div className="flex items-center gap-2">
              {userState.avatar && (
                <Image
                  src={userState.avatar}
                  alt="User Avatar"
                  width={32}
                  height={32}
                  className="rounded-full"
                />
              )}
              <span className="text-sm text-gray-900">{userState.name}</span>
            </div>
          ) : (
            <button
              onClick={() => setShowAuthPopup(true)}
              className="h-10 px-4 text-sm text-gray-900 font-medium
                border border-gray-200 rounded-xl
                hover:border-gray-400 transition-colors"
            >
              Log In
            </button>
          )}
        </div>
      </header>

      {/* Add InputTask after header with enhanced handler */}
      <div className="px-6 pt-6">
        <InputTask
          value={newTaskTitle}
          onValueChange={setNewTaskTitle}
          onAddTask={handleAddTaskWrapper}
          listName={currentListName}
        />
        
        {/* Добавляем условие для отображения фильтров */}
        {section.showFilters !== false && (
          <Filters
            onSearch={setSearchQuery}
            onFilterChange={(listId: number) => setFilterListId(listId === -1 ? null : listId.toString())}
            onSortChange={() => console.log("Sort clicked in Header")}
            totalTasks={filteredTasks?.length || 0}
            lists={lists}
            activeListId={filterListId ? parseInt(filterListId, 10) : undefined}
            hideListFilter={isListPage} // Hide list filter on list pages
            searchValue={searchQuery}
          />
        )}
      </div>

      {/* Auth Popup */}
      {showAuthPopup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-end z-50">
          <div ref={popupRef} className="bg-white w-[320px] h-full p-6 flex flex-col">
            <h2 className="text-xl text-gray-900 mb-6 transition-all duration-300 ease-in-out">
              {isRegistering ? "Create Account" : "Sign In"}
            </h2>
            
            <input
              type="email"
              placeholder="Email"
              className="w-full px-3 py-2.5 mb-3 text-sm
                bg-transparent border border-gray-200 rounded-xl
                outline-none focus:border-gray-400 transition-colors"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            
            <input
              type="password"
              placeholder="Password"
              className="w-full px-3 py-2.5 mb-3 text-sm
                bg-transparent border border-gray-200 rounded-xl
                outline-none focus:border-gray-400 transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            
            {authError && (
              <p className="text-sm text-red-500 mb-3">{authError}</p>
            )}
            
            <button
              className="w-full py-2.5 text-sm text-white font-medium
                bg-black rounded-xl hover:bg-gray-900
                transition-colors"
              onClick={handleAuthSubmit}
            >
              {isRegistering ? "Create Account" : "Sign In"}
            </button>
            
            <p className="mt-4 text-center text-sm text-gray-400">
              {isRegistering ? "Already have an account? " : "Don't have an account? "}
              <span
                className="text-gray-900 cursor-pointer hover:text-black transition-colors"
                onClick={() => setIsRegistering(!isRegistering)}
              >
                {isRegistering ? "Sign In" : "Create Account"}
              </span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}