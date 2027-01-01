import { renderToString } from "react-dom/server";
import ShopPage from "./ShopPage";
import { CancelPage, ThanksPage } from "./StatusPage";

export function renderShop(): string {
  return renderToString(<ShopPage />);
}

export function renderThanks(): string {
  return renderToString(<ThanksPage />);
}

export function renderCancel(): string {
  return renderToString(<CancelPage />);
}
