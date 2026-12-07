import type { Question } from "../types";

export function getCorrectCount(target: string, typed: string): number {
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
        if (typed[i] === target[i]) {
            correct++;
        }
    }
    return correct;
}

export function getAccuracy(target: string, typed: string): number {
    if (typed.length === 0) return 1;
    return getCorrectCount(target, typed) / typed.length;
}

export function getWpm(correctChars: number, elapsedMs: number): number {
    if (elapsedMs <= 0) return 0;
    const minutes = elapsedMs / 60000;
    return Math.round(correctChars / 5 / minutes);
}

export function getQuizScore(questions: Question[], answers: (number | null)[]): number {
    if (questions.length === 0) return 0;
    let correct = 0;
    for (let i = 0; i < questions.length; i++) {
        if (answers[i] === questions[i].correctIndex) correct++;
    }
    return correct / questions.length;
}

export function hasPassed(score: number, threshold: number): boolean {
    return score + 1e-9 >= threshold;
}