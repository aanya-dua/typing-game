import type { PracticeQuestion } from "./data/practiceQuestions";
import type { PassageRequest } from "./api/getPassage";


export type Segment =
    | { type: "text"; value: string }
    | { type: "blank"; answer: string; concepts?: number[] };

export interface Passage {
    topic: string;
    segments: Segment[];
    questions?: PracticeQuestion[];
    concepts?: string[]; // concept names from the AI
}

export type BookletIcon = "flask" | "calculator" | "globe" | "landmark" | "code" | "palette" | "lightbulb" | "graduation-cap";

export interface Booklet {
    id: string;
    name: string;
    icon?: BookletIcon;
    createdAt: number; // Date.now() when created
}

export type PassageSize = "short" | "medium" | "long";

export interface SavedPassage {
    id: string;
    name: string; // the passage topic
    size: PassageSize;
    createdAt: number;
    passage: Passage; // includes its questions
    request?: PassageRequest; // the sources and settings it was made from (missing on older passages)
    sessionId?: string; // groups passages in one multi-section batch
    sectionIndex?: number; // 0-based position within session
    sectionCount?: number; // total sections in session
    answers?: (string | null)[]; // the user's choice for each practice question, saved as they answer
    completedAt?: number; // Date.now() when both typing and quiz are done
}

// what the booklet page hands to /passage
export interface PassageLocationState {
    request?: PassageRequest; // generate a new passage from this
    passage?: Passage; // or: open this already-saved passage
    bookletId?: string; // where to save it / go back to
    size?: PassageSize;
    passageId?: string; // which saved passage this is
    newQuestions?: boolean; // make new practice questions for it while the user types
}

// what the passage page hands to /questions
export interface QuestionsLocationState {
    questions?: PracticeQuestion[];
    bookletId?: string;
    passageId?: string;
    blankResults?: boolean[];     // per-blank correct/wrong
    blankConcepts?: number[][];   // per-blank concept indices
    concepts?: string[];          // concept name list from passage
}

// what the questions page hands to /progress
export interface ProgressLocationState {
    concepts: string[];
    blankConcepts: number[][];
    questionConcepts: number[][];
    blankResults: boolean[];
    questionResults: boolean[];
    bookletId: string;
    passageId: string;
    nextPassageId?: string;
    nextPassage?: Passage;
}

// Gamification types
export type ConceptRating = 1 | 2 | 3 | 4;

export interface ConceptCard {
    id: string;             // "${passageId}:${conceptIdx}" — dedup key
    conceptName: string;
    bookletId: string;
    passageId: string;
    earnedAt: number;
}
