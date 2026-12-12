import type { ConceptRating } from "../types";
import type { Theme } from "../context/ThemeContext";

export function computeConceptRatings(
    concepts: string[],
    blankConcepts: number[][],
    questionConcepts: number[][],
    blankResults: boolean[],
    questionResults: boolean[],
): Map<number, ConceptRating> {
    const ratings = new Map<number, ConceptRating>();

    for (let c = 0; c < concepts.length; c++) {
        // Find blanks for this concept
        const blankIndices: number[] = [];
        for (let b = 0; b < blankConcepts.length; b++) {
            if (blankConcepts[b]?.includes(c)) blankIndices.push(b);
        }
        const blankCorrect = blankIndices.filter((b) => blankResults[b]).length;
        const blankMajority = blankIndices.length > 0 && blankCorrect / blankIndices.length > 0.5;

        // Find questions for this concept
        const questionIndices: number[] = [];
        for (let q = 0; q < questionConcepts.length; q++) {
            if (questionConcepts[q]?.includes(c)) questionIndices.push(q);
        }
        const questionCorrect = questionIndices.filter((q) => questionResults[q]).length;
        const questionMajority = questionIndices.length > 0 && questionCorrect / questionIndices.length > 0.5;

        let rating: ConceptRating = 1; // Seen
        if (blankMajority && questionMajority) rating = 4; // Solid
        else if (questionMajority) rating = 3;              // Applied
        else if (blankMajority) rating = 2;                 // Recalled

        ratings.set(c, rating);
    }

    return ratings;
}

export function getLevel(totalCards: number): 1 | 2 | 3 {
    if (totalCards >= 15) return 3;
    if (totalCards >= 5) return 2;
    return 1;
}

const BASE_THEMES: Theme[] = ["ocean", "minimal", "paper", "terminal"];

export function getUnlockedThemes(level: number): Theme[] {
    const themes = [...BASE_THEMES];
    if (level >= 2) themes.push("sunset");
    if (level >= 3) themes.push("lofi");
    return themes;
}

export function getThemeRequiredLevel(theme: Theme): number {
    if (theme === "sunset") return 2;
    if (theme === "lofi") return 3;
    return 1;
}
