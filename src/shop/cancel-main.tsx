import { createRoot, hydrateRoot } from "react-dom/client";
import { CancelPage } from "./StatusPage";
import "./shop.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("Root element #root not found");
}

if (root.hasChildNodes()) hydrateRoot(root, <CancelPage />);
else createRoot(root).render(<CancelPage />);
