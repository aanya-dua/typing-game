import { useState } from "react";
import type { KeyboardEvent } from "react";

// typable (optional): one flag per character of target. Characters flagged false are
// filled in automatically, so the cursor jumps over them. Leave it out to type everything.
export function useTyping(
    target: string,
    onComplete?: (typed: string, elapsedMs: number) => void,
    typable?: boolean[],
) {
    const [stored, setStored] = useState("");
    const [startTime, setStartTime] = useState<number | null>(null);
    const [endTime, setEndTime] = useState<number | null>(null);

    // Adds the correct text for every skipped character right after the cursor
    function fillSkipped(s: string): string {
        if (!typable) return s;
        let out = s;
        while (out.length < target.length && typable[out.length] === false) {
            out += target[out.length];
        }
        return out;
    }

    const typed = fillSkipped(stored);
    const isComplete = target.length > 0 && typed.length === target.length;

    const elapsedMs =
        startTime === null ? 0 : (endTime ?? Date.now()) - startTime;

    function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (isComplete) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return; // let browser shortcuts work

        if (e.key === "Backspace") {
            e.preventDefault();
            // Step back over filled-in characters, then delete the last one the user typed
            let end = typed.length;
            while (typable && end > 0 && typable[end - 1] === false) end--;
            if (end === 0) return; // nothing the user typed is behind the cursor
            setStored(typed.slice(0, end - 1));
            return;
        }

        if (e.key.length === 1) { // a letter, number, space or punctuation
            e.preventDefault();     // stops the space bar from scrolling the page
            if (typed.length >= target.length) return;

            const next = fillSkipped(typed + e.key);
            if (startTime === null) setStartTime(Date.now());
            setStored(next);
            if (next.length === target.length) {
                const now = Date.now();
                setEndTime(now);
                onComplete?.(next, now - (startTime ?? now));
            }
        }
        // every other key (Enter, Tab, arrows, Shift...) is ignored
    }

    function reset() {
        setStored("");
        setStartTime(null);
        setEndTime(null);
    }

    return { typed, isComplete, elapsedMs, handleKeyDown, reset };
}
