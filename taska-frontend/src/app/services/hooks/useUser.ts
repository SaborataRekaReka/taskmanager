import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { User } from "../../types/User";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const LOCAL_PRIVATE_ID = "privateId";
const LOCAL_PUBLIC_ID = "publicId";
const USER_REQUEST_TIMEOUT = 5000;

const useUser = () => {
  const [user, setUser] = useState<User | null>(null);
  const [friendPublicId, setFriendPublicId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const initializeUser = useCallback(async () => {
    setLoading(true);
    setError("");

    await delay(0);

    const storedPrivateId = localStorage.getItem(LOCAL_PRIVATE_ID);
    const storedPublicId = localStorage.getItem(LOCAL_PUBLIC_ID);

    try {
      let response;

      if (storedPrivateId && storedPublicId) {
        response = await axios.post(
          "http://localhost:3001/users",
          {
            privateId: storedPrivateId,
            publicId: storedPublicId,
          },
          {
            timeout: USER_REQUEST_TIMEOUT,
          }
        );

        if (response.status === 200) {
          setUser(response.data);
        }
      }

      if (!storedPrivateId || !storedPublicId || !response || response.status === 404) {
        response = await axios.post(
          "http://localhost:3001/users",
          {},
          {
            timeout: USER_REQUEST_TIMEOUT,
          }
        );

        localStorage.setItem(LOCAL_PRIVATE_ID, response.data.privateId);
        localStorage.setItem(LOCAL_PUBLIC_ID, response.data.publicId);
        setUser(response.data);
      }
    } catch (err: unknown) {
      setUser(null);

      if (axios.isAxiosError(err)) {
        if (err.response && err.response.status === 404) {
          try {
            const response = await axios.post(
              "http://localhost:3001/users",
              {},
              {
                timeout: USER_REQUEST_TIMEOUT,
              }
            );

            localStorage.setItem(LOCAL_PRIVATE_ID, response.data.privateId);
            localStorage.setItem(LOCAL_PUBLIC_ID, response.data.publicId);
            setUser(response.data);
          } catch (creationError: unknown) {
            if (axios.isAxiosError(creationError) && creationError.message) {
              console.error("useUser: failed to create user", creationError.message);
            }
            setError("Не удалось создать пользователя. Проверь backend на http://localhost:3001.");
          }
        } else {
          console.error("useUser: failed to initialize user", err.message);
          setError("Не удалось подключиться к backend на http://localhost:3001.");
        }
      } else if (err instanceof Error) {
        console.error("useUser: unexpected error", err.message);
        setError("Не удалось инициализировать пользователя.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeUser();
  }, [initializeUser]);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const sharedId = searchParams.get("sharedId");
    if (sharedId) {
      setFriendPublicId(sharedId);
    }
  }, []);

  return {
    user,
    friendPublicId,
    setFriendPublicId,
    loading,
    error,
    retry: initializeUser,
  };
};

export default useUser;
