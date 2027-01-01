import { createRoot, hydrateRoot } from "react-dom/client";
import ShopPage from "./ShopPage";
import "./shop.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("Root element #root not found");
}

if (root.hasChildNodes()) hydrateRoot(root, <ShopPage />);
else createRoot(root).render(<ShopPage />);
