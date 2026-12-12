import { useEffect, useRef } from "react";

type CharacterProps = {
    char: string;
    typedChar: string | undefined;
    isBlank: boolean;
    isCursor: boolean;
    autoFilled?: boolean; // true in review mode for chars the user doesn't retype
};

export default function Character({ char, typedChar, isBlank, isCursor, autoFilled }: CharacterProps) {
    const ref = useRef<HTMLSpanElement>(null);

    // When this character becomes the cursor, scroll the box so it stays visible
    useEffect(() => {
        if (isCursor) ref.current?.scrollIntoView({ block: "nearest" });
    }, [isCursor]);

    // In review mode, auto-filled characters (non-typable) are shown in neutral dark text
    if (autoFilled) {
        const classes = [
            "text-blue-900",
            isCursor
                ? "relative scroll-my-16 before:absolute before:left-0 before:inset-y-1 before:w-0.5 before:bg-black before:animate-blink before:content-['']"
                : "",
        ].join(" ");
        return <span ref={ref} className={classes}>{char}</span>;
    }

    const isTyped = typedChar !== undefined;
    const isCorrect = typedChar === char;
    const isWrong = isTyped && !isCorrect;

    let shown = char;
    if (isBlank) {
        shown = typedChar === undefined ? "_" : typedChar;
    }

    let color = "text-gray-400";
    if (isCorrect) color = "text-green-600";
    else if (isWrong) color = "text-red-600 bg-red-100";

    const classes = [
        "transition-colors duration-150",
        color,
        isBlank ? "border-b-2 border-gray-300" : "",
        isCursor
            ? "relative scroll-my-16 before:absolute before:left-0 before:inset-y-1 before:w-0.5 before:bg-black before:animate-blink before:content-['']"
            : "",
    ].join(" ");

    return (
        <span ref={ref} className={classes}>
            {shown}
        </span>
    );
}