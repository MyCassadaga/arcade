import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const RootView = /^\/holiday\/?$/u.test(window.location.pathname)
  ? lazy(() => import("./Holiday"))
  : lazy(async () => ({ default: (await import("./App")).App }));

const root = document.getElementById("root");
if (!root) throw new Error("Application root is missing");

createRoot(root).render(
  <StrictMode>
    <Suspense><RootView /></Suspense>
  </StrictMode>
);
