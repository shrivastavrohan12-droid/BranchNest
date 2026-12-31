import ReactDOM from "react-dom/client";
import { ThemeProvider } from "@primer/react";
import { BrowserRouter as Router } from "react-router-dom";
import "./index.css";
import { AuthProvider } from "./authContext.jsx";
import ProjectRoutes from "./Routes.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <ThemeProvider colorMode="night">
    <AuthProvider>
      <Router>
        <ProjectRoutes />
      </Router>
    </AuthProvider>
  </ThemeProvider>
);
