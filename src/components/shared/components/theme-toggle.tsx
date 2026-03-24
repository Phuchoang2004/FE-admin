import { Moon, Sun } from "lucide-react";
import { Button } from "../../ui/button";
import { useState, useEffect } from "react";

const THEME_KEY = "theme";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Initialize from localStorage or current DOM state
    const savedTheme = localStorage.getItem(THEME_KEY);
    const isDarkMode = savedTheme === "dark" || 
      (savedTheme === null && document.documentElement.classList.contains("dark"));
    setIsDark(isDarkMode);
  }, []);

  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    
    // Update DOM
    if (newIsDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem(THEME_KEY, "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem(THEME_KEY, "light");
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun className="size-5" />
      ) : (
        <Moon className="size-5" />
      )}
    </Button>
  );
}
