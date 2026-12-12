import { useState } from "react";
import { Lock } from "lucide-react";
import { useTheme, type Theme } from "../context/ThemeContext";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { getLevel, getThemeRequiredLevel, getUnlockedThemes } from "../lib/gamification";
import type { ConceptCard } from "../types";

interface ThemeColors {
    id: Theme;
    label: string;
    accent: string;
    bg: string;
    surface: string;
    text: string;
    body: string;
    faint: string;
    correct: string;
    wrong: string;
    wrongBg: string;
    border: string;
    muted: string;
    radius: string;
    font?: string;
}

const BASE_THEMES: ThemeColors[] = [
    {
        id: "ocean", label: "Ocean",
        accent: "#0b8f8a", bg: "#e3f6fa", surface: "#ffffff", text: "#0b3a53",
        body: "#1e4a63", faint: "#9bb8c8", correct: "#0b3a53", wrong: "#c92a2a",
        wrongBg: "#fde4e4", border: "#c3dfe9", muted: "#5a7f94", radius: "14px",
    },
    {
        id: "minimal", label: "Minimal",
        accent: "#8a5a3c", bg: "#efece7", surface: "#ffffff", text: "#171717",
        body: "#262626", faint: "#bdbdbd", correct: "#171717", wrong: "#b42318",
        wrongBg: "#fdecea", border: "#dcd7cf", muted: "#737373", radius: "10px",
    },
    {
        id: "paper", label: "Paper",
        accent: "#b3473b", bg: "#f3ecdc", surface: "#fbf6ea", text: "#2b2118",
        body: "#3a2e22", faint: "#bfae92", correct: "#2b2118", wrong: "#b3473b",
        wrongBg: "#f4d9d3", border: "#d8ccb0", muted: "#857560", radius: "6px",
        font: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
    },
    {
        id: "terminal", label: "Terminal",
        accent: "#7a3fb8", bg: "#1e1e1e", surface: "#252526", text: "#d4d4d4",
        body: "#cccccc", faint: "#5a5a5a", correct: "#d4d4d4", wrong: "#f44747",
        wrongBg: "rgba(244,71,71,0.22)", border: "#3c3c3c", muted: "#858585", radius: "2px",
        font: '"JetBrains Mono", monospace',
    },
];

const EXTRA_THEMES: ThemeColors[] = [
    {
        id: "sunset", label: "Sunset",
        accent: "#6b3fd4", bg: "#ffd9c7", surface: "#fffaf7", text: "#3a1f4d",
        body: "#4d2f60", faint: "#c9b3c9", correct: "#3a1f4d", wrong: "#d92d4b",
        wrongBg: "#fde0e5", border: "#f0d3d0", muted: "#8a6a94", radius: "14px",
        font: '"Poppins", sans-serif',
    },
    {
        id: "lofi", label: "Lo-fi",
        accent: "#ffb454", bg: "#151b2b", surface: "#1c2438", text: "#e9e6f2",
        body: "#d6d2e6", faint: "#4f5878", correct: "#e9e6f2", wrong: "#ff7a85",
        wrongBg: "rgba(255,122,133,0.22)", border: "#2f3a5a", muted: "#9a98b8", radius: "12px",
        font: '"Lexend", sans-serif',
    },
];

const ALL_THEMES = [...BASE_THEMES, ...EXTRA_THEMES];

function MiniPassage({ t }: { t: ThemeColors }) {
    const segments: { color: string; bg?: string; borderBottom?: string; text: string }[] = [
        { color: t.correct, text: "The " },
        { color: t.correct, borderBottom: `2px solid ${t.border}`, text: "quick" },
        { color: t.correct, text: " fox " },
        { color: t.wrong, bg: t.wrongBg, text: "j" },
        { color: t.correct, text: "mps " },
        { color: t.faint, text: "over the " },
        { color: t.faint, borderBottom: `2px solid ${t.border}`, text: "\u00A0\u00A0\u00A0\u00A0" },
        { color: t.faint, text: " dog" },
    ];

    return (
        <div
            style={{
                fontSize: "10px",
                lineHeight: 1.7,
                fontFamily: t.font ?? "inherit",
                padding: "10px 12px",
                whiteSpace: "nowrap",
                overflow: "hidden",
            }}
        >
            {segments.map((s, i) => (
                <span key={i} style={{ color: s.color, background: s.bg, borderBottom: s.borderBottom }}>
                    {s.text}
                </span>
            ))}
        </div>
    );
}

function ThemeCard({ t, selected, locked, requiredLevel, onClick }: {
    t: ThemeColors;
    selected: boolean;
    locked: boolean;
    requiredLevel: number;
    onClick: () => void;
}) {
    return (
        <button
            onClick={locked ? undefined : onClick}
            style={{
                background: t.bg,
                border: selected ? `3px solid ${t.accent}` : `2px solid ${t.border}`,
                borderRadius: t.radius,
                width: 200,
                overflow: "hidden",
                opacity: locked ? 0.5 : 1,
                cursor: locked ? "default" : "pointer",
                position: "relative",
            }}
            className="flex flex-col transition-transform hover:scale-105"
        >
            <div style={{ height: 4, background: t.accent, width: "100%" }} />
            <div
                style={{
                    background: t.surface,
                    border: `1px solid ${t.border}`,
                    borderRadius: `calc(${t.radius} / 2)`,
                    margin: "12px 12px 6px",
                }}
            >
                <MiniPassage t={t} />
            </div>
            <span
                style={{
                    color: selected ? t.accent : t.text,
                    fontFamily: t.font,
                    fontSize: "14px",
                    fontWeight: 600,
                    padding: "4px 0 10px",
                }}
            >
                {locked && <Lock size={12} className="mr-1 inline-block" style={{ color: t.muted }} />}
                {t.label}
                {locked && <span style={{ color: t.muted, fontSize: "11px", marginLeft: 4 }}>Lv {requiredLevel}</span>}
            </span>
        </button>
    );
}

export default function ThemePicker({ variant = "compact" }: { variant?: "home" | "compact" }) {
    const { theme, setTheme } = useTheme();
    const [cards] = useLocalStorage<ConceptCard[]>("typing-game:cards", []);
    const level = getLevel(cards.length);
    const unlocked = getUnlockedThemes(level);
    const [showMore, setShowMore] = useState(false);

    if (variant === "home") {
        return (
            <>
                <div className="flex flex-wrap justify-center gap-4">
                    {BASE_THEMES.map((t) => (
                        <ThemeCard
                            key={t.id}
                            t={t}
                            selected={theme === t.id}
                            locked={false}
                            requiredLevel={1}
                            onClick={() => setTheme(t.id)}
                        />
                    ))}
                </div>
                {true && ( // DEBUG — change back to: level >= 2 &&
                    <button
                        onClick={() => setShowMore(true)}
                        className="text-sm text-[var(--accent-text)] hover:underline"
                    >
                        See more themes
                    </button>
                )}
                {showMore && (
                    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30">
                        <div className="flex max-h-[90vh] max-w-[90vw] flex-col items-center gap-6 overflow-y-auto rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-8">
                            <h2 className="text-xl font-bold text-[var(--text)]">All Themes</h2>
                            <div className="flex flex-wrap justify-center gap-4">
                                {ALL_THEMES.map((t) => {
                                    const isLocked = !unlocked.includes(t.id);
                                    return (
                                        <ThemeCard
                                            key={t.id}
                                            t={t}
                                            selected={theme === t.id}
                                            locked={isLocked}
                                            requiredLevel={getThemeRequiredLevel(t.id)}
                                            onClick={() => setTheme(t.id)}
                                        />
                                    );
                                })}
                            </div>
                            <button
                                onClick={() => setShowMore(false)}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </>
        );
    }

    return (
        <div className="flex gap-1.5">
            {ALL_THEMES.map((t) => {
                const selected = theme === t.id;
                const isLocked = !unlocked.includes(t.id);
                return (
                    <button
                        key={t.id}
                        onClick={isLocked ? undefined : () => setTheme(t.id)}
                        title={isLocked ? `${t.label} (Lv ${getThemeRequiredLevel(t.id)})` : t.label}
                        style={{
                            background: selected ? t.accent : t.bg,
                            border: `2px solid ${selected ? t.accent : t.text + "33"}`,
                            borderRadius: t.id === "terminal" ? "2px" : "50%",
                            opacity: isLocked ? 0.35 : 1,
                            cursor: isLocked ? "default" : "pointer",
                        }}
                        className="h-5 w-5 transition-transform hover:scale-110"
                    />
                );
            })}
        </div>
    );
}
