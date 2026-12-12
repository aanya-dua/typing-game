import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { ProgressLocationState, ConceptCard, ConceptRating, PassageLocationState } from "../types";
import { computeConceptRatings } from "../lib/gamification";
import { addCards } from "../lib/cardStorage";

const RATING_LABELS: Record<ConceptRating, string> = {
    1: "Seen",
    2: "Recalled",
    3: "Applied",
    4: "Solid",
};

const RATING_COLORS: Record<ConceptRating, string> = {
    1: "var(--muted)",
    2: "var(--accent-text)",
    3: "var(--accent)",
    4: "var(--accent)",
};

export default function ProgressPage() {
    const navigate = useNavigate();
    const state = useLocation().state as ProgressLocationState | null;

    const ratings = useMemo(() => {
        if (!state) return new Map<number, ConceptRating>();
        return computeConceptRatings(
            state.concepts,
            state.blankConcepts,
            state.questionConcepts,
            state.blankResults,
            state.questionResults,
        );
    }, [state]);

    // Top 5 concepts sorted by rating (highest first), then alphabetically
    const topConcepts = useMemo(() => {
        if (!state) return [];
        return state.concepts
            .map((name, idx) => ({ name, idx, rating: ratings.get(idx) ?? 1 }))
            .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name))
            .slice(0, 5);
    }, [state, ratings]);

    const newCards = useMemo(() => {
        if (!state) return [];
        const cards: ConceptCard[] = [];
        for (const [idx, rating] of ratings) {
            if (rating === 4) {
                cards.push({
                    id: `${state.passageId}:${idx}`,
                    conceptName: state.concepts[idx],
                    bookletId: state.bookletId,
                    passageId: state.passageId,
                    earnedAt: Date.now(),
                });
            }
        }
        return cards;
    }, [state, ratings]);

    // Save cards immediately on mount (before animations)
    const savedRef = useRef(false);
    useEffect(() => {
        if (savedRef.current || newCards.length === 0) return;
        savedRef.current = true;
        addCards(newCards);
    }, [newCards]);

    // Animation state
    const [animPhase, setAnimPhase] = useState<"bars" | "cards" | "done">("bars");
    const [visibleBars, setVisibleBars] = useState(0);
    const [showCardIdx, setShowCardIdx] = useState(-1); // which card is currently showing (-1 = none)

    // Staggered bar animation
    useEffect(() => {
        if (topConcepts.length === 0) return;
        const timers: ReturnType<typeof setTimeout>[] = [];
        for (let i = 0; i < topConcepts.length; i++) {
            timers.push(setTimeout(() => setVisibleBars(i + 1), 300 + i * 250));
        }
        // After all bars are visible, start card phase
        const totalBarTime = 300 + topConcepts.length * 250 + 500;
        timers.push(setTimeout(() => setAnimPhase("cards"), totalBarTime));
        return () => timers.forEach(clearTimeout);
    }, [topConcepts]);

    // Card celebration animation
    useEffect(() => {
        if (animPhase !== "cards") return;
        const cardConcepts = topConcepts.filter((c) => c.rating === 4);
        if (cardConcepts.length === 0) {
            setAnimPhase("done");
            return;
        }
        const timers: ReturnType<typeof setTimeout>[] = [];
        for (let i = 0; i < cardConcepts.length; i++) {
            timers.push(setTimeout(() => setShowCardIdx(i), i * 3500));
        }
        timers.push(setTimeout(() => {
            setShowCardIdx(-1);
            setAnimPhase("done");
        }, cardConcepts.length * 3500));
        return () => timers.forEach(clearTimeout);
    }, [animPhase, topConcepts]);

    // Auto-advance after done
    useEffect(() => {
        if (animPhase !== "done") return;
        const t = setTimeout(handleContinue, 3000);
        return () => clearTimeout(t);
    }, [animPhase]);

    function handleContinue() {
        if (!state) {
            navigate("/");
            return;
        }
        if (state.nextPassage && state.nextPassageId) {
            const passageState: PassageLocationState = {
                passage: state.nextPassage,
                bookletId: state.bookletId,
                passageId: state.nextPassageId,
            };
            navigate("/passage", { state: passageState });
        } else {
            navigate(`/booklet/${state.bookletId}`);
        }
    }

    // Fallback if no state
    if (!state || topConcepts.length === 0) {
        return (
            <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6">
                <p className="text-[var(--body)]">No concept data available.</p>
                <button onClick={() => navigate("/")} className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)]">
                    Go home
                </button>
            </main>
        );
    }

    const cardConcepts = topConcepts.filter((c) => c.rating === 4);
    const activeCard = showCardIdx >= 0 ? cardConcepts[showCardIdx] : null;

    return (
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-16">
            <h1 className="text-3xl font-bold text-[var(--text)]">Concept Progress</h1>

            {/* Progress board */}
            <div className="flex w-full max-w-xl flex-col gap-3">
                {topConcepts.map((concept, i) => {
                    const visible = i < visibleBars;
                    const rating = concept.rating as ConceptRating;
                    const barWidth = (rating / 4) * 100;

                    return (
                        <div
                            key={concept.idx}
                            className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] transition-all duration-500"
                            style={{
                                opacity: visible ? 1 : 0,
                                transform: visible ? "translateY(0)" : "translateY(16px)",
                            }}
                        >
                            <div className="flex items-center justify-between px-4 py-3">
                                <span className="font-medium text-[var(--text)]">{concept.name}</span>
                                <span
                                    className="text-sm font-semibold"
                                    style={{ color: RATING_COLORS[rating] }}
                                >
                                    {RATING_LABELS[rating]}
                                </span>
                            </div>
                            <div className="h-1.5 bg-[var(--surface2)]">
                                <div
                                    className="h-full bg-[var(--accent)] transition-all duration-700 ease-out"
                                    style={{
                                        width: visible ? `${barWidth}%` : "0%",
                                        transitionDelay: `${i * 200}ms`,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Card celebration overlay */}
            {activeCard && (
                <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/20">
                    <div
                        className="flex w-80 flex-col items-center gap-5 rounded-[var(--radius-lg)] border-2 border-[var(--accent)] bg-[var(--surface)] px-14 py-12 shadow-[var(--shadow)] animate-[card-pop_0.5s_ease-out]"
                    >
                        <span className="text-6xl">&#9733;</span>
                        <p className="text-2xl font-bold text-[var(--text)]">{activeCard.name}</p>
                        <p className="text-lg font-semibold text-[var(--accent)]">Solid — Card Earned!</p>
                    </div>
                </div>
            )}

            {/* Continue button */}
            <button
                onClick={handleContinue}
                className="rounded-[var(--radius)] bg-[var(--btn)] px-6 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
            >
                {state.nextPassage ? "Next Section" : "Back to Booklet"}
            </button>
        </main>
    );
}
