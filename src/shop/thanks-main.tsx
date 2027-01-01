import { createRoot, hydrateRoot } from "react-dom/client";
import { ThanksPage } from "./StatusPage";
import "./shop.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("Root element #root not found");
}

if (root.hasChildNodes()) hydrateRoot(root, <ThanksPage />);
else createRoot(root).render(<ThanksPage />);
