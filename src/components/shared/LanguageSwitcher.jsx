import { useLanguage } from "../../hooks/useLanguage";

export default function LanguageSwitcher() {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-600 hover:border-primary transition-colors text-white text-sm font-medium"
    >
      <span>{language === "en" ? "EN" : "AR"}</span>
    </button>
  );
}
