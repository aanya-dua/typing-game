import type { ConceptCard } from "../types";
import { notifyStorageChanged } from "../hooks/useLocalStorage";

const CARDS_KEY = "typing-game:cards";

export function getCards(): ConceptCard[] {
    try {
        const raw = localStorage.getItem(CARDS_KEY);
        return raw ? (JSON.parse(raw) as ConceptCard[]) : [];
    } catch {
        return [];
    }
}

// Adds cards, skipping any whose id already exists (dedup)
export function addCards(newCards: ConceptCard[]): void {
    const existing = getCards();
    const existingIds = new Set(existing.map((c) => c.id));
    const toAdd = newCards.filter((c) => !existingIds.has(c.id));
    if (toAdd.length === 0) return;
    try {
        localStorage.setItem(CARDS_KEY, JSON.stringify([...existing, ...toAdd]));
        notifyStorageChanged(CARDS_KEY);
    } catch {
        // storage full
    }
}

export function getBookletCards(bookletId: string): ConceptCard[] {
    return getCards().filter((c) => c.bookletId === bookletId);
}

export function getTotalCardCount(): number {
    return getCards().length;
}
