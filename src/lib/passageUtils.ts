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

import { samplePassage } from "../data/samplePassage";

const target = getTarget(samplePassage.segments);
const flags = getBlankFlags(samplePassage.segments);
console.log(target);
console.log(target.length, flags.length);   // these two numbers must match
console.log(flags.filter(Boolean).length);  // should be 14+12+14+6 = 46