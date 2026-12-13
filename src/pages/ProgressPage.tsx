import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { ProgressLocationState, ConceptCard, ConceptRating, PassageLocationState } from "../types";
import { computeConceptRatings } from "../lib/gamification";
import { addCards } from "../lib/cardStorage";
import { markPassageCompleted } from "../lib/passageStorage";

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

// Animation timing (ms)
const BAR_FADE_IN = 300;
const BAR_FILL = 600;
const CARD_SHOW = 1500;
const PAUSE_BETWEEN = 200;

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

    // Save cards and mark passage completed immediately on mount (before animations)
    const savedRef = useRef(false);
    useEffect(() => {
        if (savedRef.current) return;
        savedRef.current = true;
        if (newCards.length > 0) addCards(newCards);
        if (state) markPassageCompleted(state.bookletId, state.passageId);
    }, [newCards, state]);

    // Sequential animation state
    // activeConcept: which concept (0-based index into topConcepts) is currently animating
    // phase per concept: "fade-in" → "filling" → "card" (if level 4) → next concept
    const [activeConcept, setActiveConcept] = useState(-1); // -1 = not started
    const [conceptPhase, setConceptPhase] = useState<"fade-in" | "filling" | "card" | "done">("fade-in");
    const [finished, setFinished] = useState(false);

    // Start the sequence
    useEffect(() => {
        if (topConcepts.length === 0) return;
        const t = setTimeout(() => setActiveConcept(0), 300);
        return () => clearTimeout(t);
    }, [topConcepts]);

    // Drive the animation for the current concept
    useEffect(() => {
        if (activeConcept < 0 || activeConcept >= topConcepts.length) return;

        const concept = topConcepts[activeConcept];
        const timers: ReturnType<typeof setTimeout>[] = [];

        // Phase 1: fade in (bar appears)
        setConceptPhase("fade-in");

        // Phase 2: fill the bar
        timers.push(setTimeout(() => setConceptPhase("filling"), BAR_FADE_IN));

        if (concept.rating === 4) {
            // Phase 3: show card celebration
            timers.push(setTimeout(() => setConceptPhase("card"), BAR_FADE_IN + BAR_FILL));

            // Phase 4: move to next concept
            timers.push(setTimeout(() => {
                setConceptPhase("done");
                if (activeConcept + 1 < topConcepts.length) {
                    setActiveConcept(activeConcept + 1);
                } else {
                    setFinished(true);
                }
            }, BAR_FADE_IN + BAR_FILL + CARD_SHOW));
        } else {
            // No card — just pause then move on
            timers.push(setTimeout(() => {
                setConceptPhase("done");
                if (activeConcept + 1 < topConcepts.length) {
                    setActiveConcept(activeConcept + 1);
                } else {
                    setFinished(true);
                }
            }, BAR_FADE_IN + BAR_FILL + PAUSE_BETWEEN));
        }

        return () => timers.forEach(clearTimeout);
    }, [activeConcept, topConcepts]);

    // Auto-advance after all done
    useEffect(() => {
        if (!finished) return;
        const t = setTimeout(handleContinue, 2000);
        return () => clearTimeout(t);
    }, [finished]);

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

    // The concept currently showing a card (if any)
    const showingCard = conceptPhase === "card" ? topConcepts[activeConcept] : null;

    return (
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-16">
            <h1 className="text-3xl font-bold text-[var(--text)]">Concept Progress</h1>

            {/* Progress board */}
            <div className="flex w-full max-w-xl flex-col gap-3">
                {topConcepts.map((concept, i) => {
                    // A concept is visible once it's the active one or any previous one
                    const isVisible = i <= activeConcept;
                    // The bar fills when this concept has reached the "filling" phase or later
                    const isFilling = i < activeConcept || (i === activeConcept && conceptPhase !== "fade-in");
                    // Pulsing when this concept is showing its card
                    const isPulsing = i === activeConcept && conceptPhase === "card";
                    const rating = concept.rating as ConceptRating;
                    const barWidth = (rating / 4) * 100;

                    return (
                        <div
                            key={concept.idx}
                            className={`overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] transition-all duration-500 ${isPulsing ? "ring-2 ring-[var(--accent)] scale-[1.02]" : ""}`}
                            style={{
                                opacity: isVisible ? 1 : 0,
                                transform: isVisible ? (isPulsing ? "scale(1.02)" : "translateY(0)") : "translateY(16px)",
                            }}
                        >
                            <div className="flex items-center justify-between px-4 py-3">
                                <span className="font-medium text-[var(--text)]">{concept.name}</span>
                                <span
                                    className="text-sm font-semibold transition-colors duration-500"
                                    style={{ color: isFilling ? RATING_COLORS[rating] : "var(--muted)" }}
                                >
                                    {isFilling ? RATING_LABELS[rating] : "..."}
                                </span>
                            </div>
                            <div className="h-1.5 bg-[var(--surface2)]">
                                <div
                                    className="h-full bg-[var(--accent)] transition-all ease-out"
                                    style={{
                                        width: isFilling ? `${barWidth}%` : "0%",
                                        transitionDuration: `${BAR_FILL}ms`,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Card celebration overlay */}
            {showingCard && (
                <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/20">
                    <div
                        className="flex w-80 flex-col items-center gap-5 rounded-[var(--radius-lg)] border-2 border-[var(--accent)] bg-[var(--surface)] px-14 py-12 shadow-[var(--shadow)] animate-[card-pop_0.5s_ease-out]"
                    >
                        <span className="text-6xl">&#9733;</span>
                        <p className="text-2xl font-bold text-[var(--text)]">{showingCard.name}</p>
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
