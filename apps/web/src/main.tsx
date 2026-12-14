import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

const Holiday = lazy(() => import("./Holiday"));
const holidayRoute = /^\/holiday\/?$/u.test(window.location.pathname);

const root = document.getElementById("root");
if (!root) throw new Error("Application root is missing");

createRoot(root).render(
  <StrictMode>
    {holidayRoute ? <Suspense><Holiday /></Suspense> : <App />}
  </StrictMode>
);
