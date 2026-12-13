// DEBUG ONLY — remove this entire file and its imports when done testing
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { addCards, getCards } from "../lib/cardStorage";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { getLevel } from "../lib/gamification";
import type { Booklet, ConceptCard, ProgressLocationState } from "../types";
import { notifyStorageChanged } from "../hooks/useLocalStorage";

function makeCards(count: number, bookletId: string): ConceptCard[] {
    const existing = getCards();
    const cards: ConceptCard[] = [];
    for (let i = 0; i < count; i++) {
        const id = `debug-${Date.now()}-${i}`;
        cards.push({
            id,
            conceptName: `Test Concept ${existing.length + i + 1}`,
            bookletId,
            passageId: `debug-passage-${Date.now()}`,
            earnedAt: Date.now(),
        });
    }
    return cards;
}

export default function DebugPanel() {
    const navigate = useNavigate();
    const location = useLocation();
    const [cards] = useLocalStorage<ConceptCard[]>("typing-game:cards", []);
    const [booklets] = useLocalStorage<Booklet[]>("typing-game:booklets", []);
    const level = getLevel(cards.length);
    const [selectedBooklet, setSelectedBooklet] = useState("");

    // On workspace page, auto-detect booklet from URL
    const urlBookletId = location.pathname.match(/\/booklet\/(.+)/)?.[1];
    const targetBooklet = selectedBooklet || urlBookletId || "debug";

    function addN(n: number) {
        addCards(makeCards(n, targetBooklet));
    }

    function resetCards() {
        localStorage.removeItem("typing-game:cards");
        notifyStorageChanged("typing-game:cards");
    }

    function simulateProgress() {
        const state: ProgressLocationState = {
            concepts: ["Newton's Laws", "Momentum", "Impulse", "Conservation of Energy", "Friction"],
            blankConcepts: [[0], [1], [0, 1], [2], [3], [4], [3, 4]],
            questionConcepts: [[0], [1, 2], [3], [4], [0, 3]],
            blankResults: [true, true, true, true, true, false, true],
            questionResults: [true, true, true, true, true],
            bookletId: targetBooklet,
            passageId: `debug-${Date.now()}`,
        };
        navigate("/progress", { state });
    }

    // Move up on pages where bottom-left conflicts with sidebar buttons
    const isWorkspace = location.pathname.startsWith("/booklet/");

    return (
        <div
            className="fixed left-4 z-50 flex flex-col gap-2 rounded-lg border-2 border-dashed border-red-400 bg-black/80 p-3 text-xs text-white"
            style={{ bottom: isWorkspace ? "12rem" : "1rem" }}
        >
            <p className="font-bold text-red-400">DEBUG — remove later</p>
            <p>Cards: {cards.length} | Level: {level}</p>
            <select
                value={selectedBooklet}
                onChange={(e) => setSelectedBooklet(e.target.value)}
                className="rounded bg-gray-700 px-1 py-0.5 text-white"
            >
                <option value="">{urlBookletId ? "This booklet" : "No booklet (debug)"}</option>
                {booklets.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                ))}
            </select>
            <div className="flex gap-1">
                <button onClick={() => addN(1)} className="rounded bg-red-600 px-2 py-1 hover:bg-red-500">+1 card</button>
                <button onClick={() => addN(5)} className="rounded bg-red-600 px-2 py-1 hover:bg-red-500">+5 cards</button>
                <button onClick={() => addN(10)} className="rounded bg-red-600 px-2 py-1 hover:bg-red-500">+10 cards</button>
            </div>
            <div className="flex gap-1">
                <button onClick={resetCards} className="rounded bg-gray-600 px-2 py-1 hover:bg-gray-500">Reset cards</button>
                <button onClick={simulateProgress} className="rounded bg-blue-600 px-2 py-1 hover:bg-blue-500">Sim progress</button>
            </div>
        </div>
    );
}
