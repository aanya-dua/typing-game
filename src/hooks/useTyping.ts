import { useState } from "react";
import type { KeyboardEvent } from "react";

export function useTyping(target: string, onComplete?: (typed: string, elapsedMs: number) => void) {
    const [typed, setTyped] = useState("");
    const [startTime, setStartTime] = useState<number | null>(null);
    const [endTime, setEndTime] = useState<number | null>(null);

    const isComplete = target.length > 0 && typed.length === target.length;

    const elapsedMs =
        startTime === null ? 0 : (endTime ?? Date.now()) - startTime;

    function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (isComplete) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return; // let browser shortcuts work

        if (e.key === "Backspace") {
            e.preventDefault();
            setTyped(typed.slice(0, -1));
            return;
        }

        if (e.key.length === 1) { // a letter, number, space or punctuation
            e.preventDefault();     // stops the space bar from scrolling the page
            if (typed.length >= target.length) return;

            const next = typed + e.key;
            if (startTime === null) setStartTime(Date.now());
            setTyped(next);
            if (next.length === target.length) {
                const now = Date.now();
                setEndTime(now);
                onComplete?.(next, now - (startTime ?? now));
            }
        }
        // every other key (Enter, Tab, arrows, Shift...) is ignored
    }

    function reset() {
        setTyped("");
        setStartTime(null);
        setEndTime(null);
    }

    return { typed, isComplete, elapsedMs, handleKeyDown, reset };
}