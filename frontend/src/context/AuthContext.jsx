import React, { createContext, useContext, useState } from "react";
import { Navigate } from "react-router-dom";
import { authApi } from "../api/apiService";
import { auth } from "../config/firebase";
import { signInWithEmailAndPassword, signOut as firebaseSignOut } from "firebase/auth";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("isAuthenticated") === "true";
  });

  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch {
        return null;
      }
    }
    const email = localStorage.getItem("email");
    const name = localStorage.getItem("name");
    const userId = localStorage.getItem("userId");
    if (email || userId) {
      return { email, name, userId };
    }
    return null;
  });

  const signIn = async (credentials) => {
    try {
      const response = await authApi.login({
        email: credentials.email,
        password: credentials.password,
      });

      const data = response.data;

      if (data && data.idToken) {
        try {
          await signInWithEmailAndPassword(auth, credentials.email, credentials.password);
        } catch {}

        const userData = {
          userId: auth.currentUser?.uid || data.userId,
          email: credentials.email,
          name: data.name || auth.currentUser?.displayName || ""
        };

        localStorage.setItem("token", data.idToken);
        localStorage.setItem("refreshToken", data.refreshToken || "");
        localStorage.setItem("userId", userData.userId);
        localStorage.setItem("email", userData.email);
        localStorage.setItem("name", userData.name);
        localStorage.setItem("user", JSON.stringify(userData));
        localStorage.setItem("isAuthenticated", "true");

        setIsAuthenticated(true);
        setUser(userData);

        return data;
      } else {
        alert(data?.message || data?.error || "Login failed. Please check credentials.");
        return null;
      }
    } catch (error) {
      const msg =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        "Invalid credentials";
      alert(msg);
      return null;
    }
  };

  const signUp = async (userData) => {
    try {
      const response = await authApi.register({
        name: userData.name,
        email: userData.email,
        password: userData.password,
      });

      return {
        success: true,
        message: response.data?.message || "User registered successfully!",
        data: response.data
      };
    } catch (error) {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        "Registration failed. Please check your details.";

      return {
        success: false,
        error: errorMessage
      };
    }
  };

  const signOut = async () => {
    try {
      await authApi.logout();
    } catch {}

    try {
      await firebaseSignOut(auth);
    } catch {}

    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem("isAuthenticated");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userId");
    localStorage.removeItem("email");
    localStorage.removeItem("name");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/signin" replace />;
  return children;
};

export const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
};
