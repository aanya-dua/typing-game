import type { Passage, PassageSize, SavedPassage } from "../types";
import type { PracticeQuestion } from "../data/practiceQuestions";
import { getPassage, type PassageRequest } from "../api/getPassage";
import { notifyStorageChanged } from "../hooks/useLocalStorage";

export function passagesKey(bookletId: string): string {
    return `typing-game:passages:${bookletId}`;
}

// A booklet's saved passages, ordered so multi-section sessions appear in sequence
export function getSavedPassages(bookletId: string): SavedPassage[] {
    try {
        const raw = localStorage.getItem(passagesKey(bookletId));
        if (!raw) return [];
        const list = JSON.parse(raw) as SavedPassage[];
        return list.sort((a, b) => {
            // Non-session passages sort by createdAt among themselves
            if (!a.sessionId && !b.sessionId) return a.createdAt - b.createdAt;
            // Non-session passages come before session passages with the same createdAt
            if (!a.sessionId) return a.createdAt <= b.createdAt ? -1 : 1;
            if (!b.sessionId) return a.createdAt >= b.createdAt ? 1 : -1;
            // Different sessions sort by createdAt
            if (a.sessionId !== b.sessionId) return a.createdAt - b.createdAt;
            // Same session: sort by sectionIndex
            return (a.sectionIndex ?? 0) - (b.sectionIndex ?? 0);
        });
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
    session?: { sessionId: string; sectionIndex: number; sectionCount: number },
): SavedPassage {
    const saved: SavedPassage = {
        id: crypto.randomUUID(),
        name: passage.topic,
        size,
        createdAt: Date.now(),
        passage,
        request,
        ...session,
    };
    writeSavedPassages(bookletId, [...getSavedPassages(bookletId), saved]);
    return saved;
}

// Swaps in new practice questions for a saved passage; the passage text stays the same
export function saveNewQuestions(bookletId: string, passageId: string, questions: PracticeQuestion[]): void {
    writeSavedPassages(
        bookletId,
        getSavedPassages(bookletId).map((p) =>
            // the old answers belong to the old questions, so they go too
            p.id === passageId ? { ...p, passage: { ...p.passage, questions }, answers: undefined } : p,
        ),
    );
}

// Saves the user's answers for a passage's quiz (null entries = not yet answered)
export function saveAnswers(bookletId: string, passageId: string, answers: (string | null)[] | undefined): void {
    writeSavedPassages(
        bookletId,
        getSavedPassages(bookletId).map((p) =>
            p.id === passageId ? { ...p, answers } : p,
        ),
    );
}

// Marks a passage as completed (both typing and quiz done)
export function markPassageCompleted(bookletId: string, passageId: string): void {
    writeSavedPassages(
        bookletId,
        getSavedPassages(bookletId).map((p) =>
            p.id === passageId ? { ...p, completedAt: p.completedAt ?? Date.now() } : p,
        ),
    );
}

// ---- Passages being generated in the background ----
// Kept outside any page, so generating keeps going if the user opens another passage meanwhile.

export interface PendingPassage {
    id: string;
    size: PassageSize;
    error?: string; // set if generating failed
    // Multi-section batch fields
    depth?: number; // total sections in this batch (undefined = single passage)
    completed?: number; // how many sections have finished
    total?: number; // alias for depth, used in UI progress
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

    getPassage({ ...request, numQuestions: request.numQuestions ?? 5 })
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

// Generates a multi-section study session with parallel API calls (max 3 concurrent)
export function generateSession(bookletId: string, request: PassageRequest, size: PassageSize, depth: number): void {
    if (depth <= 1) {
        generatePassage(bookletId, request, size);
        return;
    }

    const pendingId = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    setPending(bookletId, [
        ...getPending(bookletId),
        { id: pendingId, size, depth, completed: 0, total: depth },
    ]);

    let completed = 0;
    let failed = 0;
    let lastError = "";

    function updateProgress() {
        setPending(
            bookletId,
            getPending(bookletId).map((p) =>
                p.id === pendingId ? { ...p, completed } : p,
            ),
        );
    }

    function onDone() {
        if (completed + failed < depth) return;
        if (failed > 0) {
            setPending(
                bookletId,
                getPending(bookletId).map((p) =>
                    p.id === pendingId
                        ? { ...p, completed, error: `${failed} of ${depth} passages failed. ${lastError}`.trim() }
                        : p,
                ),
            );
        } else {
            dismissPending(bookletId, pendingId);
        }
    }

    // Simple concurrency limiter: run up to 3 at a time
    const MAX_CONCURRENT = 3;
    let running = 0;
    let next = 0;

    function runNext() {
        while (running < MAX_CONCURRENT && next < depth) {
            const idx = next++;
            running++;
            const sectionRequest: PassageRequest = {
                ...request,
                numQuestions: request.numQuestions ?? 5,
                sectionIndex: idx,
                sectionCount: depth,
            };
            getPassage(sectionRequest)
                .then((passage) => {
                    addSavedPassage(bookletId, passage, size, request, {
                        sessionId,
                        sectionIndex: idx,
                        sectionCount: depth,
                    });
                    completed++;
                    updateProgress();
                })
                .catch((e: Error) => {
                    failed++;
                    lastError = e.message;
                })
                .finally(() => {
                    running--;
                    onDone();
                    runNext();
                });
        }
    }

    runNext();
}
