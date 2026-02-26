import { useContext } from "react";
import { LanguageContext } from "../context/LanguageContext";
import { translations } from "../lib/translations";

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }

  const { language, toggleLanguage } = context;

  const t = (key) => {
    return translations[language][key] || translations["en"][key] || key;
  };

  return { language, toggleLanguage, t };
}
