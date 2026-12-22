import React from "react";
import { Navigate, useRoutes } from "react-router-dom";
import Dashboard from "./components/dashboard/Dashboard";
import Profile from "./components/user/Profile";
import Login from "./components/auth/Login";
import Signup from "./components/auth/Signup";
import CreateRepository from "./components/repository/CreateRepository";
import RepositoryDetail from "./components/repository/RepositoryDetail";

const Protected = ({ children }) => localStorage.getItem("token") ? children : <Navigate to="/auth" replace />;
const Guest = ({ children }) => localStorage.getItem("token") ? <Navigate to="/" replace /> : children;

export default function ProjectRoutes() {
  return useRoutes([
    { path: "/", element: <Protected><Dashboard /></Protected> },
    { path: "/create", element: <Protected><CreateRepository /></Protected> },
    { path: "/repo/:id", element: <Protected><RepositoryDetail /></Protected> },
    { path: "/profile", element: <Protected><Profile /></Protected> },
    { path: "/auth", element: <Guest><Login /></Guest> },
    { path: "/signup", element: <Guest><Signup /></Guest> },
    { path: "*", element: <Navigate to="/" replace /> },
  ]);
}
