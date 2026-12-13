import { createContext, useContext, useEffect } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { getLevel, getUnlockedThemes } from "../lib/gamification";
import type { ConceptCard } from "../types";

export type Theme = "ocean" | "minimal" | "paper" | "terminal" | "sunset" | "lofi";

interface ThemeContextValue {
    theme: Theme;
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
    theme: "minimal",
    setTheme: () => {},
});

function getValidTheme(stored: Theme): Theme {
    // Read cards directly from localStorage to compute level (avoid circular hook dependency)
    let totalCards = 0;
    try {
        const raw = localStorage.getItem("typing-game:cards");
        if (raw) totalCards = (JSON.parse(raw) as ConceptCard[]).length;
    } catch { /* empty */ }
    const level = getLevel(totalCards);
    const unlocked = getUnlockedThemes(level);
    return unlocked.includes(stored) ? stored : "minimal";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeRaw] = useLocalStorage<Theme>("typing-game:theme", "minimal");
    const validTheme = getValidTheme(theme);

    function setTheme(t: Theme) {
        // Only allow setting unlocked themes
        const validated = getValidTheme(t);
        setThemeRaw(validated);
    }

    useEffect(() => {
        document.documentElement.dataset.theme = validTheme;
    }, [validTheme]);

    return (
        <ThemeContext.Provider value={{ theme: validTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return useContext(ThemeContext);
}
