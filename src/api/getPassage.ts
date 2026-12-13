import type { Passage } from "../types";
import type { PracticeQuestion } from "../data/practiceQuestions";
import { samplePassage } from "../data/samplePassage";

export interface PassageRequest {
    sourceText: string;
    lengthChars?: number;
    focus?: string;
    questionDifficulty?: number; // 0 (easy) to 10 (hard)
    numQuestions?: number; // defaults to 5
    passPercent?: number; // 0 to 100: share of practice questions needed to move on (missing = 0)
    sectionIndex?: number; // 0-based, which section of a multi-section session
    sectionCount?: number; // total sections in the session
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

// Asks the AI for a fresh set of practice questions for a passage the user already has.
// Without the original request (older saved passages), the passage itself is the source.
export async function getNewQuestions(passage: Passage, request?: PassageRequest): Promise<PracticeQuestion[]> {
    // The passage with its blanks marked the way the AI writes them, like <blank>velocity</blank>
    const passageText = passage.segments
        .map((s) => (s.type === "text" ? s.value : `<blank>${s.answer}</blank>`))
        .join("");

    const res = await fetch("/api/passage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            mode: "questions",
            sourceText: request?.sourceText ?? passageText.replace(/<\/?blank>/g, ""),
            focus: request?.focus,
            questionDifficulty: request?.questionDifficulty,
            numQuestions: request?.numQuestions ?? 5,
            passageText,
            previousQuestions: (passage.questions ?? []).map((q) => q.question),
        }),
    });
    if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not make new questions.");
    }
    return ((await res.json()) as { questions: PracticeQuestion[] }).questions;
}
