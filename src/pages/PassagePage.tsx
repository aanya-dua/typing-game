import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getPassage } from "../api/getPassage";
import type { PassageRequest } from "../api/getPassage";
import type { Passage as PassageData } from "../types";
import Passage from "../components/Passage";
import ResultsScreen from "./ResultsScreen";
import { getTarget, getBlankFlags } from "../lib/passageUtils";
import { getAccuracy, getCorrectCount, getWpm } from "../lib/scoring";
import { useTyping } from "../hooks/useTyping";
import LoadingScreen from "../components/LoadingScreen";

export default function PassagePage() {
    const navigate = useNavigate();
    const request = (useLocation().state as PassageRequest | null) ?? undefined;

    const [passage, setPassage] = useState<PassageData | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [focused, setFocused] = useState(false);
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

    const target = useMemo(() => (passage ? getTarget(passage.segments) : ""), [passage]);
    const isBlank = useMemo(() => (passage ? getBlankFlags(passage.segments) : []), [passage]);

    const { typed, isComplete, elapsedMs, handleKeyDown, reset } = useTyping(target);

    useEffect(() => {
        if (passage) typingRef.current?.focus();
    }, [passage]);

    function handleRetry() {
        reset();
        typingRef.current?.focus();
    }

    function goToQuestions() {
        navigate("/questions", { state: { questions: passage?.questions } });
    }

    if (error) return <p className="p-8">{error}</p>;
    if (!passage) return request ? <LoadingScreen /> : <p className="p-8">Loading...</p>;

    const accuracy = getAccuracy(target, typed);
    const wpm = getWpm(getCorrectCount(target, typed), elapsedMs);
    const progress = target.length > 0 ? (typed.length / target.length) * 100 : 0;

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-sky-100 px-6 py-8">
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
        </main>
    );
}