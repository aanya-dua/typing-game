import type { Passage, PassageSize, SavedPassage } from "../types";
import type { PracticeQuestion } from "../data/practiceQuestions";
import { getPassage, type PassageRequest } from "../api/getPassage";
import { notifyStorageChanged } from "../hooks/useLocalStorage";

export function passagesKey(bookletId: string): string {
    return `typing-game:passages:${bookletId}`;
}

// A booklet's saved passages, in the order they were created
export function getSavedPassages(bookletId: string): SavedPassage[] {
    try {
        const raw = localStorage.getItem(passagesKey(bookletId));
        return raw ? (JSON.parse(raw) as SavedPassage[]) : [];
    } catch {
        return [];
    }
}

function writeSavedPassages(bookletId: string, passages: SavedPassage[]): void {
    try {
        localStorage.setItem(passagesKey(bookletId), JSON.stringify(passages));
        notifyStorageChanged(passagesKey(bookletId));
    } catch {
        // storage full or blocked: the passage still works, it just isn't saved
    }
}

export function addSavedPassage(
    bookletId: string,
    passage: Passage,
    size: PassageSize,
    request?: PassageRequest,
): SavedPassage {
    const saved: SavedPassage = {
        id: crypto.randomUUID(),
        name: passage.topic,
        size,
        createdAt: Date.now(),
        passage,
        request,
    };
    writeSavedPassages(bookletId, [...getSavedPassages(bookletId), saved]);
    return saved;
}

// Swaps in new practice questions for a saved passage; the passage text stays the same
export function saveNewQuestions(bookletId: string, passageId: string, questions: PracticeQuestion[]): void {
    writeSavedPassages(
        bookletId,
        getSavedPassages(bookletId).map((p) =>
            p.id === passageId ? { ...p, passage: { ...p.passage, questions } } : p,
        ),
    );
}

// ---- Passages being generated in the background ----
// Kept outside any page, so generating keeps going if the user opens another passage meanwhile.

export interface PendingPassage {
    id: string;
    size: PassageSize;
    error?: string; // set if generating failed
}

const NONE: PendingPassage[] = [];
const pending: Record<string, PendingPassage[]> = {};
const listeners = new Set<() => void>();

function setPending(bookletId: string, list: PendingPassage[]) {
    pending[bookletId] = list;
    listeners.forEach((listener) => listener());
}

// For useSyncExternalStore
export function subscribePending(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getPending(bookletId: string): PendingPassage[] {
    return pending[bookletId] ?? NONE;
}

export function dismissPending(bookletId: string, pendingId: string): void {
    setPending(bookletId, getPending(bookletId).filter((p) => p.id !== pendingId));
}

// Asks the AI for a passage and saves it to the booklet when it is ready
export function generatePassage(bookletId: string, request: PassageRequest, size: PassageSize): void {
    const pendingId = crypto.randomUUID();
    setPending(bookletId, [...getPending(bookletId), { id: pendingId, size }]);

    getPassage(request)
        .then((passage) => {
            addSavedPassage(bookletId, passage, size, request);
            dismissPending(bookletId, pendingId);
        })
        .catch((e: Error) => {
            setPending(
                bookletId,
                getPending(bookletId).map((p) => (p.id === pendingId ? { ...p, error: e.message } : p)),
            );
        });
}
