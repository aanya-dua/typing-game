import type { Segment } from "../types";

export function getTarget(segments: Segment[]): string {
    return segments
        .map((segment) => (segment.type === "text" ? segment.value : segment.answer))
        .join("");
}

export function getBlankFlags(segments: Segment[]): boolean[] {
    return segments.flatMap((segment) => {
        if (segment.type === "text") {
            return Array.from(segment.value, () => false);
        }
        return Array.from(segment.answer, () => true);
    });
}
