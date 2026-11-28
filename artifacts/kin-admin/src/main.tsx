import { createRoot } from "react-dom/client";
import { initI18n, type SupportedLanguage } from "@workspace/i18n";
import App from "./App";
import { APP_NAME } from "./config";
import "./index.css";

const savedLanguage = localStorage.getItem("kin_language");
const browserLanguage = navigator.language?.slice(0, 2);
const language: SupportedLanguage =
  savedLanguage === "en" || savedLanguage === "rw"
    ? savedLanguage
    : browserLanguage === "rw"
      ? "rw"
      : "en";

initI18n(language);
document.title = `${APP_NAME} Admin`;

createRoot(document.getElementById("root")!).render(<App />);
