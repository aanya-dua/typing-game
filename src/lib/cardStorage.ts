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

// Adds cards, skipping any whose id already exists OR whose concept name
// already has a card in the same booklet (so the same concept across sections doesn't duplicate)
export function addCards(newCards: ConceptCard[]): void {
    const existing = getCards();
    const existingIds = new Set(existing.map((c) => c.id));
    const existingNames = new Map<string, Set<string>>(); // bookletId → set of concept names
    for (const c of existing) {
        let names = existingNames.get(c.bookletId);
        if (!names) { names = new Set(); existingNames.set(c.bookletId, names); }
        names.add(c.conceptName.toLowerCase());
    }
    const toAdd = newCards.filter((c) => {
        if (existingIds.has(c.id)) return false;
        const names = existingNames.get(c.bookletId);
        if (names?.has(c.conceptName.toLowerCase())) return false;
        // Track the name so later cards in the same batch don't duplicate either
        if (!existingNames.has(c.bookletId)) existingNames.set(c.bookletId, new Set());
        existingNames.get(c.bookletId)!.add(c.conceptName.toLowerCase());
        return true;
    });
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
