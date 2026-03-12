"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useUser from "./services/hooks/useUser";
import Popup from "./components/Popup";

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, error, retry } = useUser();

  const [showPopup, setShowPopup] = useState(false);
  const [taskText, setTaskText] = useState("");
  const [recipientId, setRecipientId] = useState("");

  const sharedId = searchParams.get("sharedId");

  useEffect(() => {
    if (!loading && user && !sharedId) {
      router.push("/dashboard");
    }
  }, [user, loading, sharedId, router]);

  useEffect(() => {
    if (sharedId) {
      setShowPopup(true);
      setRecipientId(sharedId);
    }
  }, [sharedId]);

  async function handleSubmitTask() {
    try {
      const response = await fetch("http://localhost:3001/public/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicId: recipientId,
          title: taskText,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        console.log("Задача создана:", data);
        setShowPopup(false);
      } else {
        console.error("Ошибка при создании задачи:", data);
      }
    } catch (requestError) {
      console.error("Сетевая ошибка:", requestError);
    }
  }

  if (loading && !sharedId) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center h-screen">
        <h1 className="text-2xl">Загрузка...</h1>
      </main>
    );
  }

  if (!user && !sharedId) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center h-screen px-6 text-center">
        <h1 className="mb-3 text-2xl font-semibold">Не удалось загрузить проект</h1>
        <p className="mb-4 max-w-md text-sm text-gray-600">
          {error || "Фронтенд не смог получить ответ от backend на http://localhost:3001."}
        </p>
        <button
          type="button"
          onClick={retry}
          className="rounded-md bg-black px-4 py-2 text-white"
        >
          Повторить
        </button>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col items-center justify-center h-screen">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Taska</h1>
        <p className="mb-8">Loading your tasks...</p>
      </div>

      {showPopup && (
        <Popup
          isOpen={showPopup}
          onClose={() => setShowPopup(false)}
          taskText={taskText}
          setTaskText={setTaskText}
          recipientId={recipientId}
          handleSubmitTask={handleSubmitTask}
          searchParams={new URLSearchParams(window.location.search)}
          fixedRecipient={true}
        />
      )}
    </main>
  );
}
