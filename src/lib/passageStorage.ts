import type { Passage, PassageSize, SavedPassage } from "../types";

export function passagesKey(bookletId: string): string {
    return `typing-game:passages:${bookletId}`;
}

export function addSavedPassage(bookletId: string, passage: Passage, size: PassageSize): void {
    try {
        const raw = localStorage.getItem(passagesKey(bookletId));
        const existing = raw ? (JSON.parse(raw) as SavedPassage[]) : [];
        const saved: SavedPassage = {
            id: crypto.randomUUID(),
            name: passage.topic,
            size,
            createdAt: Date.now(),
            passage,
        };
        localStorage.setItem(passagesKey(bookletId), JSON.stringify([...existing, saved]));
    } catch {
        // storage full or blocked: the passage still works, it just isn't saved
    }
}