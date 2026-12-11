import type { Segment } from "../types";

// Returns the target text for a passage, which is the concatenation of all text and answers
export function getTarget(segments: Segment[]): string {
    return segments
        .map((segment) => (segment.type === "text" ? segment.value : segment.answer))
        .join("");
}

// Returns an array of booleans indicating which characters in the target are part of a blank
export function getBlankFlags(segments: Segment[]): boolean[] {
    return segments.flatMap((segment) => {
        if (segment.type === "text") {
            return Array.from(segment.value, () => false);
        }
        return Array.from(segment.answer, () => true);
    });
}

export type BlankRange = { index: number; start: number; end: number; answer: string };

// Returns the ranges of all blanks in the passage
export function getBlankRanges(segments: Segment[]): BlankRange[] {
    const ranges: BlankRange[] = [];
    let pos = 0;
    for (const segment of segments) {
        if (segment.type === "text") {
            pos += segment.value.length;
        } else {
            ranges.push({ index: ranges.length, start: pos, end: pos + segment.answer.length, answer: segment.answer });
            pos += segment.answer.length;
        }
    }
    return ranges;
}

// Returns the blank that is currently being typed, or null if none
export function getActiveBlank(blanks: BlankRange[], target: string, typed: string): BlankRange | null {
    const pos = typed.length;
    return (
        blanks.find((b) => {
            if (pos < b.start || pos > b.end) return false;
            const beforeIsCorrect = b.start === 0 || typed[b.start - 1] === target[b.start - 1];
            const lastIsCorrect = pos === b.end && typed[b.end - 1] === target[b.end - 1];
            return beforeIsCorrect && !lastIsCorrect;
        }) ?? null
    );
}

// Returns the order in which letters should be revealed for hints
export function getRevealOrder(answer: string): number[] {
    const letters = Array.from(answer, (_, i) => i).filter((i) => answer[i] !== " ");
    if (letters.length === 0) return [];
    const first = letters[0];
    const last = letters[letters.length - 1];
    const middle = letters[Math.floor((letters.length - 1) / 2)];
    return [...new Set([first, last, middle, ...letters])];
}

// Returns the hint text for a given answer and number of hints used
export function getHintText(answer: string, hintsUsed: number): string {
    const revealed = new Set(getRevealOrder(answer).slice(0, hintsUsed));
    return Array.from(answer, (c, i) => (c === " " ? " " : revealed.has(i) ? c : "_")).join("");
}

// One flag per character: true only for the characters of the listed blanks.
// Used in the review round so the user retypes just the blanks they got help on.
export function getReviewTypable(segments: Segment[], blankIndices: Set<number>): boolean[] {
    let blankIndex = 0;
    return segments.flatMap((segment) => {
        if (segment.type === "text") {
            return Array.from(segment.value, () => false);
        }
        const typable = blankIndices.has(blankIndex);
        blankIndex++;
        return Array.from(segment.answer, () => typable);
    });
}

// Keeps only the sentences that contain a missed blank. Because removing sentences
// renumbers the blanks, it also returns the missed blanks' numbers in the new passage.
export function getMissedSentences(
    segments: Segment[],
    missed: Set<number>,
): { segments: Segment[]; missed: Set<number> } {
    type Sentence = { segments: Segment[]; missedHere: boolean[]; hasMissed: boolean };
    const sentences: Sentence[] = [];
    let current: Sentence = { segments: [], missedHere: [], hasMissed: false };
    let blankIndex = 0;

    for (const segment of segments) {
        if (segment.type === "blank") {
            const isMissed = missed.has(blankIndex);
            current.segments.push(segment);
            current.missedHere.push(isMissed); // one entry per blank in this sentence, in order
            if (isMissed) current.hasMissed = true;
            blankIndex++;
            continue;
        }
        // Split at whitespace that follows . ! or ? (the punctuation stays with its sentence)
        const pieces = segment.value.split(/(?<=[.!?])\s+/);
        pieces.forEach((piece, i) => {
            if (i > 0) {
                sentences.push(current);
                current = { segments: [], missedHere: [], hasMissed: false };
            }
            if (piece) current.segments.push({ type: "text", value: piece });
        });
    }
    if (current.segments.length > 0) sentences.push(current);

    const result: Segment[] = [];
    const newMissed = new Set<number>();
    let newBlankIndex = 0;
    sentences
        .filter((s) => s.hasMissed)
        .forEach((s, i) => {
            if (i > 0) result.push({ type: "text", value: " " });
            result.push(...s.segments);
            for (const isMissed of s.missedHere) {
                if (isMissed) newMissed.add(newBlankIndex);
                newBlankIndex++;
            }
        });
    return { segments: result, missed: newMissed };
}
