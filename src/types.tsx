export type Segment =
    | { type: "text"; value: string }
    | { type: "blank"; answer: string };

export interface Passage {
    topic: string;
    segments: Segment[];
}