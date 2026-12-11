import type { PracticeQuestion } from "./data/practiceQuestions";

export type Segment =
    | { type: "text"; value: string }
    | { type: "blank"; answer: string };

export interface Passage {
    topic: string;
    segments: Segment[];
    questions?: PracticeQuestion[];
}

export interface Booklet {
    id: string;
    name: string;
    createdAt: number; // Date.now() when created
}