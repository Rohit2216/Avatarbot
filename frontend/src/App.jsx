import React from "react";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import { SignIn } from "./pages/SignIn";
import { SignUp } from "./pages/SignUp";
import { ProtectedRoute, PublicRoute } from "./context/AuthContext";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Layout from "./layout/Layout";
import Dashboard from "./pages/Dashboard";
import Devices from "./pages/Board";
import Rooms from "./pages/Rooms";
import Profile from "./pages/Profile";
import Settings from "./pages/Setting";

const AppContent = () => {
  const { isAuthenticated, signIn, signUp, signOut } = useAuth();

  return (
    <HashRouter>
      <Routes>
        <Route
          path="/signin"
          element={
            <PublicRoute isAuthenticated={isAuthenticated}>
              <SignIn onSignIn={signIn} />
            </PublicRoute>
          }
        />

        <Route
          path="/signup"
          element={
            <PublicRoute isAuthenticated={isAuthenticated}>
              <SignUp onSignUp={signUp} />
            </PublicRoute>
          }
        />

        <Route
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <Layout onSignOut={signOut} />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/devices" element={<Devices />} />
          <Route path="/boards" element={<Navigate to="/devices" replace />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/ac-boards" element={<Navigate to="/devices" replace />} />
          <Route path="/ac-rooms" element={<Navigate to="/rooms" replace />} />
          <Route path="/curtain-boards" element={<Navigate to="/devices" replace />} />
          <Route path="/curtain-rooms" element={<Navigate to="/rooms" replace />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        <Route
          path="*"
          element={
            <Navigate to={isAuthenticated ? "/" : "/signin"} replace />
          }
        />
      </Routes>
    </HashRouter>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
