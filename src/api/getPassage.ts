import type { Passage } from "../types";
import { samplePassage } from "../data/samplePassage";
import { practiceQuestions } from "../data/practiceQuestions";

export interface PassageRequest {
    sourceText: string;
    lengthChars?: number;
    focus?: string;
}

export async function getPassage(request?: PassageRequest): Promise<Passage> {
    if (!request) return samplePassage;

    // TEMPORARY FAKE: replaced with a real fetch later
    await new Promise((r) => setTimeout(r, 2000));
    return { ...samplePassage, questions: practiceQuestions };
}