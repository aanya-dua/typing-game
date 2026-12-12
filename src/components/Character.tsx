import { useEffect, useRef } from "react";

type CharacterProps = {
    char: string;
    typedChar: string | undefined;
    isBlank: boolean;
    isCursor: boolean;
    autoFilled?: boolean; // true in review mode for chars the user doesn't retype
};

const CURSOR = "relative scroll-my-16 before:absolute before:left-0 before:inset-y-1 before:w-[var(--cursor-w)] before:bg-[var(--cursor)] before:opacity-[var(--cursor-opacity)] before:animate-blink before:content-['']";

export default function Character({ char, typedChar, isBlank, isCursor, autoFilled }: CharacterProps) {
    const ref = useRef<HTMLSpanElement>(null);

    // When this character becomes the cursor, scroll the box so it stays visible
    useEffect(() => {
        if (isCursor) ref.current?.scrollIntoView({ block: "nearest" });
    }, [isCursor]);

    // In review mode, auto-filled characters (non-typable) are shown in neutral text
    if (autoFilled) {
        const classes = [
            "text-[var(--body)]",
            isCursor ? CURSOR : "",
        ].join(" ");
        return <span ref={ref} className={classes}>{char}</span>;
    }

    const isTyped = typedChar !== undefined;
    const isCorrect = typedChar === char;
    const isWrong = isTyped && !isCorrect;

    let shown = char;
    if (isBlank) {
        shown = typedChar === undefined ? "\u00A0" : typedChar;
    }

    let color = "text-[var(--faint)]";
    let extraClass = "";
    if (isCorrect) {
        color = "text-[var(--correct)]";
        if (isBlank) extraClass = "char-blank-correct";
    } else if (isWrong) {
        color = "text-[var(--wrong)] bg-[var(--wrong-bg)]";
        extraClass = "char-wrong";
    }

    if (isBlank && !isTyped) {
        extraClass = "char-blank";
    } else if (isBlank && isTyped && !isWrong) {
        extraClass = "char-blank-correct";
    }

    const classes = [
        "transition-colors duration-150",
        color,
        extraClass,
        isBlank ? "border-b-2 border-[var(--border)]" : "",
        isCursor ? CURSOR : "",
    ].join(" ");

    return (
        <span ref={ref} className={classes}>
            {shown}
        </span>
    );
}
