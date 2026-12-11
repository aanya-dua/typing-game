import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getPassage } from "../api/getPassage";
import type { PassageRequest } from "../api/getPassage";
import type { Passage as PassageData, Segment } from "../types";
import Passage from "../components/Passage";
import ResultsScreen from "./ResultsScreen";
import { getTarget, getBlankFlags, getBlankRanges, getActiveBlank, getReviewTypable, getMissedSentences } from "../lib/passageUtils";
import { getAccuracy, getCorrectCount, getWpm } from "../lib/scoring";
import { useTyping } from "../hooks/useTyping";
import LoadingScreen from "../components/LoadingScreen";
import HintBar from "../components/HintBar";

export default function PassagePage() {
    const navigate = useNavigate();
    const request = (useLocation().state as PassageRequest | null) ?? undefined;

    const [passage, setPassage] = useState<PassageData | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [focused, setFocused] = useState(false);
    // The review round (null = first round): only the sentences with missed blanks,
    // and the numbers of those missed blanks, which are the only parts the user retypes
    const [review, setReview] = useState<{ segments: Segment[]; missed: Set<number> } | null>(null);
    const [blankHelp, setBlankHelp] = useState<Record<number, { hints: number; answer: boolean }>>({});
    const [firstRoundStats, setFirstRoundStats] = useState<{ accuracy: number; wpm: number } | null>(null);
    const typingRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        getPassage(request)
            .then((p) => {
                if (!cancelled) setPassage(p);
            })
            .catch((e: Error) => {
                if (!cancelled) setError(e.message);
            });
        return () => {
            cancelled = true;
        };
    }, [request]);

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

    const { typed, isComplete, elapsedMs, handleKeyDown, reset } = useTyping(target, handleComplete, typable);
    const activeBlank = isReview || isComplete ? null : getActiveBlank(blanks, target, typed);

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

    function handleComplete(finalTyped: string, finalElapsedMs: number) {
        if (isReview || !passage) return;
        const missed = new Set(Object.keys(blankHelp).map(Number));
        if (missed.size === 0) return;
        setFirstRoundStats({
            accuracy: getAccuracy(target, finalTyped),
            wpm: getWpm(getCorrectCount(target, finalTyped), finalElapsedMs),
        });
        setReview(getMissedSentences(passage.segments, missed));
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
        navigate("/questions", { state: { questions: passage?.questions } });
    }

    if (error) return <p className="p-8">{error}</p>;
    if (!passage) return request ? <LoadingScreen /> : <p className="p-8">Loading...</p>;

    // After a review round, show the stats from the first (full) round instead
    const accuracy = firstRoundStats?.accuracy ?? getAccuracy(target, typed);
    const wpm = firstRoundStats?.wpm ?? getWpm(getCorrectCount(target, typed), elapsedMs);
    const progress = target.length > 0 ? (typed.length / target.length) * 100 : 0;

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-sky-100 px-6 pt-8 pb-52">
            {/* Progress bar */}
            <div className="fixed inset-x-0 top-0 h-1 bg-gray-200">
                <div
                    className="h-full bg-blue-600 transition-all duration-200 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>

            <button
                onClick={goToQuestions}
                className="fixed top-4 right-4 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
                Skip to practice questions
            </button>

            <h1 className="text-center text-3xl font-bold text-blue-900">{passage.topic}</h1>

            {isReview && (
                <p className="text-center text-lg text-blue-800">
                    Review: retype the blanks you needed help with
                </p>
            )}

            {/* The one and only box around the passage */}
            <div
                ref={typingRef}
                tabIndex={0}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                className="w-full max-w-7xl max-h-[60vh] cursor-text overflow-y-auto scroll-smooth rounded-3xl border-2 border-gray-200 bg-white p-10 shadow-sm outline-none transition-colors focus:border-blue-400 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                <Passage target={target} isBlank={isBlank} typed={typed} />
            </div>

            {!focused && !isComplete && (
                <p className="text-center text-gray-500">Click the text to continue typing</p>
            )}

            {isComplete && (
                <ResultsScreen accuracy={accuracy} wpm={wpm} onRetry={handleRetry} onGoToQuestions={goToQuestions} />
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