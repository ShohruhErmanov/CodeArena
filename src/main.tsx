import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/chakra-petch/600.css";
import "@fontsource-variable/ibm-plex-sans/wght.css";
import "./styles/index.css";
import { RouterProvider } from "react-router";
import { router } from "./app/router";

const container = document.getElementById("root");
if (!container) throw new Error("Root element #root is missing from index.html");

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
