export type Segment =
    | { type: "text"; value: string }
    | { type: "blank"; answer: string };

export interface Question {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
}

export interface Passage {
    topic: string;
    segments: Segment[];
    questions: Question[];
}