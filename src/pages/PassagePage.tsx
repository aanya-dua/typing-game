import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getPassage, getNewQuestions } from "../api/getPassage";
import type { PassageRequest } from "../api/getPassage";
import type { Passage as PassageData, Segment } from "../types";
import Passage from "../components/Passage";
import ResultsScreen from "./ResultsScreen";
import { getTarget, getBlankFlags, getBlankRanges, getActiveBlank, getReviewTypable, getMissedSentences, getRevealOrder } from "../lib/passageUtils";
import { getAccuracy, getCorrectCount, getWpm } from "../lib/scoring";
import { useTyping } from "../hooks/useTyping";
import LoadingScreen from "../components/LoadingScreen";
import HintBar from "../components/HintBar";
import LevelBadge from "../components/LevelBadge";
import type { PassageLocationState, QuestionsLocationState } from "../types";
import { addSavedPassage, getSavedPassages, saveNewQuestions } from "../lib/passageStorage";

export default function PassagePage() {
    const navigate = useNavigate();
    const state = (useLocation().state as PassageLocationState | null) ?? undefined;
    const request = state?.request;
    const savedPassage = state?.passage;
    const bookletId = state?.bookletId;
    const size = state?.size;
    const passageId = state?.passageId;
    const wantsNewQuestions = Boolean(state?.newQuestions && savedPassage && bookletId && passageId);

    const [passage, setPassage] = useState<PassageData | null>(savedPassage ?? null);
    // "loading" while new practice questions are being made after "Try again"
    const [questionsStatus, setQuestionsStatus] = useState<"ready" | "loading" | "failed">(
        wantsNewQuestions ? "loading" : "ready",
    );
    const [error, setError] = useState<string | null>(null);
    const [focused, setFocused] = useState(false);
    // The review round (null = first round): only the sentences with missed blanks,
    // and the numbers of those missed blanks, which are the only parts the user retypes
    const [review, setReview] = useState<{ segments: Segment[]; missed: Set<number> } | null>(null);
    const [blankHelp, setBlankHelp] = useState<Record<number, { hints: number; answer: boolean }>>({});
    const [firstRoundStats, setFirstRoundStats] = useState<{ accuracy: number; wpm: number } | null>(null);
    const typingRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (savedPassage) return undefined; // already have it, no AI call

        let cancelled = false;
        getPassage(request)
            .then((p) => {
                if (cancelled) return;
                setPassage(p);
                if (request && bookletId && size) {
                    const saved = addSavedPassage(bookletId, p, size, request);
                    // swap the request for the saved passage, so a refresh doesn't generate again
                    navigate("/passage", { replace: true, state: { passage: p, bookletId, passageId: saved.id } });
                }
            })
            .catch((e: Error) => {
                if (!cancelled) setError(e.message);
            });
        return () => {
            cancelled = true;
        };
    }, [request, savedPassage]);

    // After "Try again": make new practice questions while the user retypes the same passage
    useEffect(() => {
        if (!wantsNewQuestions || !savedPassage || !bookletId || !passageId) return;
        const saved = getSavedPassages(bookletId).find((p) => p.id === passageId);
        getNewQuestions(savedPassage, saved?.request)
            .then((questions) => {
                // Saved even if the user has left this page, so the booklet has them next time
                saveNewQuestions(bookletId, passageId, questions);
                const updated = { ...savedPassage, questions };
                setPassage(updated);
                setQuestionsStatus("ready");
                // a refresh now shows the new questions instead of asking for more
                navigate("/passage", { replace: true, state: { passage: updated, bookletId, passageId } });
            })
            .catch(() => setQuestionsStatus("failed")); // keep the previous questions
        // runs once, when the page opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const segments = review?.segments ?? passage?.segments;
    const isReview = review !== null;

    const target = useMemo(() => (segments ? getTarget(segments) : ""), [segments]);
    const isBlank = useMemo(() => (segments ? getBlankFlags(segments) : []), [segments]);
    const blanks = useMemo(() => (segments ? getBlankRanges(segments) : []), [segments]);
    // In the review round only the missed blanks are typed; everything else is filled in
    const typable = useMemo(
        () => (review ? getReviewTypable(review.segments, review.missed) : undefined),
        [review],
    );

    const { typed, isComplete, elapsedMs, handleKeyDown: typingKeyDown, reset } = useTyping(target, handleComplete, typable);
    // In a review round the cursor only stops on the blanks being retyped, so hints work there too
    const activeBlank = isComplete ? null : getActiveBlank(blanks, target, typed);

    // Compute which character positions have hint letters revealed
    const hintRevealed = useMemo(() => {
        const revealed = new Set<number>();
        for (const blank of blanks) {
            const help = blankHelp[blank.index];
            if (!help) continue;
            const order = getRevealOrder(blank.answer);
            const count = help.answer ? order.length : help.hints;
            for (let h = 0; h < count; h++) {
                revealed.add(blank.start + order[h]);
            }
        }
        return revealed.size > 0 ? revealed : undefined;
    }, [blanks, blankHelp]);

    function handleKeyDown(e: React.KeyboardEvent<HTMLElement>) {
        if (e.key === "Tab") {
            e.preventDefault();
            handleHint();
            return;
        }
        typingKeyDown(e);
    }

    useEffect(() => {
        if (passage) typingRef.current?.focus();
    }, [passage]);

    function handleRetry() {
        setFirstRoundStats(null);
        setReview(null);
        setBlankHelp({});
        reset();
        typingRef.current?.focus();
    }

    // Runs at the end of every round. Blanks that got a hint or the answer, or were finished with
    // any wrong character, go into another review round, until every blank is typed cleanly.
    function handleComplete(finalTyped: string, finalElapsedMs: number) {
        if (!segments) return;
        const missed = new Set(Object.keys(blankHelp).map(Number));
        for (const b of blanks) {
            if (finalTyped.slice(b.start, b.end) !== target.slice(b.start, b.end)) missed.add(b.index);
        }
        if (missed.size === 0) return;
        // The results screen shows the first (full) round's stats, not a review round's
        if (!isReview) {
            setFirstRoundStats({
                accuracy: getAccuracy(target, finalTyped),
                wpm: getWpm(getCorrectCount(target, finalTyped), finalElapsedMs),
            });
        }
        setReview(getMissedSentences(segments, missed));
        setBlankHelp({});
        reset();
    }

    function handleHint() {
        if (!activeBlank) return;
        const i = activeBlank.index;
        setBlankHelp((prev) => ({
            ...prev,
            [i]: { hints: (prev[i]?.hints ?? 0) + 1, answer: prev[i]?.answer ?? false },
        }));
    }

    function handleAnswer() {
        if (!activeBlank) return;
        const i = activeBlank.index;
        setBlankHelp((prev) => ({
            ...prev,
            [i]: { hints: prev[i]?.hints ?? 0, answer: true },
        }));
    }

    function goToQuestions() {
        if (questionsStatus === "loading") return;
        // Compute per-blank results: true if no help was used
        const blankResults = blanks.map((b) => !blankHelp[b.index]);
        // Extract per-blank concept indices from passage segments
        const blankConcepts = passage?.segments
            .filter((s): s is Extract<typeof s, { type: "blank" }> => s.type === "blank")
            .map((s) => s.concepts ?? []) ?? [];

        const questionsState: QuestionsLocationState = {
            questions: passage?.questions,
            bookletId,
            passageId,
            blankResults,
            blankConcepts,
            concepts: passage?.concepts,
        };
        navigate("/questions", { state: questionsState });
    }

    if (error) return <p className="p-8 text-[var(--body)]">{error}</p>;
    if (!passage) return request ? <LoadingScreen /> : <p className="p-8 text-[var(--body)]">Loading...</p>;

    // After a review round, show the stats from the first (full) round instead
    const accuracy = firstRoundStats?.accuracy ?? getAccuracy(target, typed);
    const wpm = firstRoundStats?.wpm ?? getWpm(getCorrectCount(target, typed), elapsedMs);
    const progress = target.length > 0 ? (typed.length / target.length) * 100 : 0;

    return (
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-8 px-6 pt-8 pb-52">
            {/* Progress bar */}
            <div className="fixed inset-x-0 top-0 z-20 h-1 bg-[var(--border)]">
                <div
                    className="h-full bg-[var(--accent)] transition-all duration-200 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>

            <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
                <LevelBadge />
                <button
                    onClick={goToQuestions}
                    disabled={questionsStatus === "loading"}
                    className="rounded-[var(--radius)] bg-[var(--btn)] px-3 py-1.5 text-sm text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
                >
                    {questionsStatus === "loading" ? "Generating new questions..." : "Skip to practice questions"}
                </button>
            </div>
            <Link
                to={bookletId ? `/booklet/${bookletId}` : "/"}
                className="fixed top-4 left-4 z-20 rounded-[var(--radius)] bg-[var(--btn)] px-2.5 py-1 text-xs text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
            >
                {bookletId ? "\u2190 Back to booklet" : "\u2190 Home"}
            </Link>

            <h1 className="mt-6 text-center text-xl font-bold text-[var(--text)]">{passage.topic}</h1>

            {isReview && (
                <p className="text-center text-lg text-[var(--body)]">
                    Review: retype the blanks you missed or needed help with
                </p>
            )}

            {/* Hint label above the passage — always takes space to prevent layout shift */}
            <div className="flex w-full max-w-7xl justify-end -mb-4">
                <p className={`text-sm transition-opacity duration-300 ${activeBlank ? "text-[var(--muted)] animate-pulse" : "text-transparent"}`}>
                    Press Tab for hint
                </p>
            </div>

            {/* The one and only box around the passage */}
            <div
                ref={typingRef}
                tabIndex={0}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className="w-full max-w-7xl max-h-[60vh] cursor-text overflow-y-auto scroll-smooth rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-10 shadow-[var(--shadow)] outline-none transition-colors focus:border-[var(--accent-text)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                <Passage
                    target={target}
                    isBlank={isBlank}
                    typed={typed}
                    typable={typable}
                    hintRevealed={hintRevealed}
                />
            </div>

            {!focused && !isComplete && (
                <p className="text-center text-[var(--muted)]">Click the text to continue typing</p>
            )}

            {isComplete && (
                <ResultsScreen
                    accuracy={accuracy}
                    wpm={wpm}
                    onRetry={handleRetry}
                    onGoToQuestions={goToQuestions}
                    questionsLoading={questionsStatus === "loading"}
                />
            )}

            {questionsStatus === "failed" && (
                <p className="text-center text-[var(--muted)]">
                    Couldn't make new questions, so you'll get the previous ones.
                </p>
            )}

            {activeBlank && (
                <HintBar
                    answer={activeBlank.answer}
                    hintsUsed={blankHelp[activeBlank.index]?.hints ?? 0}
                    answerShown={blankHelp[activeBlank.index]?.answer ?? false}
                    onHint={handleHint}
                    onAnswer={handleAnswer}
                />
            )}

        </main>
    );
}
