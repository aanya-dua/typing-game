import { useTheme, type Theme } from "../context/ThemeContext";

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

const THEMES: ThemeColors[] = [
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

// A tiny fake passage preview: some "typed" chars, a "wrong" char, some faint untyped chars, and a blank
function MiniPassage({ t }: { t: ThemeColors }) {
    const segments: { color: string; bg?: string; borderBottom?: string; text: string }[] = [
        // Correctly typed words
        { color: t.correct, text: "The " },
        // A blank that's been typed correctly (underlined)
        { color: t.correct, borderBottom: `2px solid ${t.border}`, text: "quick" },
        { color: t.correct, text: " fox " },
        // A wrong character
        { color: t.wrong, bg: t.wrongBg, text: "j" },
        // Correct after wrong
        { color: t.correct, text: "mps " },
        // Untyped faint text
        { color: t.faint, text: "over the " },
        // An untyped blank (spaces with underline)
        { color: t.faint, borderBottom: `2px solid ${t.border}`, text: "\u00A0\u00A0\u00A0\u00A0" },
        // More faint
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
                <span
                    key={i}
                    style={{
                        color: s.color,
                        background: s.bg,
                        borderBottom: s.borderBottom,
                    }}
                >
                    {s.text}
                </span>
            ))}
        </div>
    );
}

export default function ThemePicker({ variant = "compact" }: { variant?: "home" | "compact" }) {
    const { theme, setTheme } = useTheme();

    if (variant === "home") {
        return (
            <div className="flex justify-center gap-4">
                {THEMES.map((t) => {
                    const selected = theme === t.id;
                    return (
                        <button
                            key={t.id}
                            onClick={() => setTheme(t.id)}
                            style={{
                                background: t.bg,
                                border: selected ? `3px solid ${t.accent}` : `2px solid ${t.border}`,
                                borderRadius: t.radius,
                                width: 200,
                                overflow: "hidden",
                            }}
                            className="flex flex-col transition-transform hover:scale-105"
                        >
                            {/* Accent bar */}
                            <div style={{ height: 4, background: t.accent, width: "100%" }} />

                            {/* Passage card preview */}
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

                            {/* Label */}
                            <span
                                style={{
                                    color: selected ? t.accent : t.text,
                                    fontFamily: t.font,
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    padding: "4px 0 10px",
                                }}
                            >
                                {t.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        );
    }

    return (
        <div className="flex gap-1.5">
            {THEMES.map((t) => {
                const selected = theme === t.id;
                return (
                    <button
                        key={t.id}
                        onClick={() => setTheme(t.id)}
                        title={t.label}
                        style={{
                            background: selected ? t.accent : t.bg,
                            border: `2px solid ${selected ? t.accent : t.text + "33"}`,
                            borderRadius: t.id === "terminal" ? "2px" : "50%",
                        }}
                        className="h-5 w-5 transition-transform hover:scale-110"
                    />
                );
            })}
        </div>
    );
}
