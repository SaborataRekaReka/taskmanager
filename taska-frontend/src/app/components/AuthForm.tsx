"use client";

import { useState } from 'react';
import axios from 'axios';

const AuthForm = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");

  const handleSignInSubmit = async () => {
    setAuthError("");

    if (!email.trim() || !password.trim()) {
      setAuthError("Email и пароль не могут быть пустыми");
      return;
    }

    try {
      const response = await axios.post("http://localhost:3001/auth/login", {
        email,
        password,
      });

      if (response.data.success) {
        localStorage.setItem("token", response.data.token);
        window.location.reload();
      } else {
        setAuthError("Неверный email или пароль");
      }
    } catch (error) {
      setAuthError("Ошибка входа, попробуйте еще раз");
      console.error("Sign In error:", error);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input 
        type="email" 
        placeholder="Email" 
        className="w-[180px] h-8 px-3 text-sm text-gray-900 
          bg-white border border-gray-200 rounded-xl
          outline-none focus:border-gray-400 transition-colors" 
        value={email} 
        onChange={(e) => setEmail(e.target.value)} 
      />
      
      <input 
        type="password" 
        placeholder="Password" 
        className="w-[140px] h-8 px-3 text-sm text-gray-900 
          bg-white border border-gray-200 rounded-xl
          outline-none focus:border-gray-400 transition-colors" 
        value={password} 
        onChange={(e) => setPassword(e.target.value)} 
      />
      
      <button 
        className="h-8 px-4 text-sm text-white font-medium
          bg-black rounded-xl hover:bg-gray-900
          transition-colors duration-200"
        onClick={handleSignInSubmit}
      >
        Sign In
      </button>

      {authError && (
        <p className="text-sm text-red-500 absolute top-full left-0 mt-1">{authError}</p>
      )}
    </div>
  );
};

export default AuthForm;