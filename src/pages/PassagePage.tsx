import { useEffect, useMemo, useRef, useState } from "react";
import { getPassage } from "../api/getPassage";
import type { Passage as PassageData } from "../types";
import Passage from "../components/Passage";
import ResultsScreen from "./ResultsScreen";
import Quiz from "../components/Quiz";
import { getTarget, getBlankFlags } from "../lib/passageUtils";
import { getAccuracy, getCorrectCount, getWpm } from "../lib/scoring";
import { useTyping } from "../hooks/useTyping";

export default function PassagePage() {
    const [passage, setPassage] = useState<PassageData | null>(null);
    const [error, setError] = useState(false);
    const [focused, setFocused] = useState(false);
    const typingRef = useRef<HTMLDivElement>(null);
    const resultsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        getPassage()
            .then((p) => {
                if (!cancelled) setPassage(p);
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });
        return () => {
            cancelled = true;
        };
    }, []);
 
    const target = useMemo(() => (passage ? getTarget(passage.segments) : ""), [passage]);
    const isBlank = useMemo(() => (passage ? getBlankFlags(passage.segments) : []), [passage]);

    const { typed, isComplete, elapsedMs, handleKeyDown, reset } = useTyping(target);

    useEffect(() => {
        if (passage) typingRef.current?.focus();
    }, [passage]);

    useEffect(() => {
        if (isComplete) {
            typingRef.current?.blur();
            resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, [isComplete]);

    function handleRetry() {
        reset();
        typingRef.current?.focus();
    }

    if (error) return <p className="p-8">Could not load the passage.</p>;
    if (!passage) return <p className="p-8">Loading...</p>;

    const accuracy = getAccuracy(target, typed);
    const wpm = getWpm(getCorrectCount(target, typed), elapsedMs);
    const progress = target.length > 0 ? (typed.length / target.length) * 100 : 0;

    return (
        <main className="flex min-h-screen flex-col items-center justify-start gap-8 bg-sky-100 px-6 pt-16 pb-8">
            {/* Progress bar */}
            <div className="fixed inset-x-0 top-0 h-1 bg-gray-200">
                <div
                    className="h-full bg-blue-600 transition-all duration-200 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>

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
                <div ref={resultsRef} className="grid w-full max-w-7xl grid-cols-1 items-start gap-8 lg:grid-cols-[20rem_1fr]">
                    <div className="lg:sticky lg:top-8">
                        <ResultsScreen accuracy={accuracy} wpm={wpm} onRetry={handleRetry} />
                    </div>
                    {passage.questions.length > 0 && (
                        <Quiz
                            questions={passage.questions}
                            onPass={() => console.log("Next passage goes here")}
                        />
                    )}
                </div>
            )}
        </main>
    );
}