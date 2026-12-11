import type { Passage } from "../types";
import { samplePassage } from "../data/samplePassage";

export interface PassageRequest {
    sourceText: string;
    lengthChars?: number;
    focus?: string;
    questionDifficulty?: number; // 0 (easy) to 10 (hard)
}

export async function getPassage(request?: PassageRequest): Promise<Passage> {
    if (!request) return samplePassage;

    const res = await fetch("/api/passage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
    });
    if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not generate a passage.");
    }
    return (await res.json()) as Passage;
}