import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { practiceQuestions } from "../data/practiceQuestions";
import Character from "../components/Character";
import { useTyping } from "../hooks/useTyping";
import { getTarget, getBlankFlags } from "../lib/passageUtils";
import { getSavedPassages } from "../lib/passageStorage";
import type { PassageLocationState, QuestionsLocationState } from "../types";

// Stored as the selection when the user presses "I don't know". It never matches a choice,
// so it counts as a wrong answer but no answer button turns red.
const DONT_KNOW = "__dont_know__";

export default function QuestionsPage() {
    const navigate = useNavigate();
    const state = useLocation().state as QuestionsLocationState | null;
    const questions = state?.questions ?? practiceQuestions;
    const bookletId = state?.bookletId;
    const passageId = state?.passageId;

    // This passage and the one after it in the booklet (in the order they were created)
    const bookletPassages = bookletId ? getSavedPassages(bookletId) : [];
    const currentIndex = bookletPassages.findIndex((p) => p.id === passageId);
    const thisPassage = currentIndex >= 0 ? bookletPassages[currentIndex] : undefined;
    const nextPassage = currentIndex >= 0 ? bookletPassages[currentIndex + 1] : undefined;

    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [focused, setFocused] = useState(false);
    const typingRef = useRef<HTMLDivElement>(null);

    const current = questions[index];
    const isLast = index === questions.length - 1;
    const answeredWrong = selected !== null && selected !== current.answer;

    // The explanation sentence as plain text, plus which characters are hidden as blanks
    const explanation = useMemo(() => getTarget(current.explanation), [current]);
    const isBlank = useMemo(() => getBlankFlags(current.explanation), [current]);
    const { typed, isComplete, handleKeyDown, reset } = useTyping(answeredWrong ? explanation : "");

    // Put the cursor in the typing box as soon as it appears
    useEffect(() => {
        if (answeredWrong) typingRef.current?.focus();
    }, [answeredWrong]);

    const canGoNext = selected !== null && (!answeredWrong || isComplete);

    function handleChoice(choice: string) {
        setSelected(choice);
        if (choice === current.answer) setScore((s) => s + 1);
    }

    function handleNext() {
        reset();
        if (isLast) {
            setFinished(true);
        } else {
            setIndex((i) => i + 1);
            setSelected(null);
        }
    }

    function handleRestart() {
        reset();
        setIndex(0);
        setSelected(null);
        setScore(0);
        setFinished(false);
    }

    // Same passage again, with new questions made while the user retypes it.
    // Without a saved passage (the sample), the same questions just start over.
    function handleTryAgain() {
        if (!thisPassage) {
            handleRestart();
            return;
        }
        const passageState: PassageLocationState = {
            passage: thisPassage.passage,
            bookletId,
            passageId: thisPassage.id,
            newQuestions: true,
        };
        navigate("/passage", { state: passageState });
    }

    function handleNextPassage() {
        if (!nextPassage) return;
        const passageState: PassageLocationState = { passage: nextPassage.passage, bookletId, passageId: nextPassage.id };
        navigate("/passage", { state: passageState });
    }

    function choiceColor(choice: string) {
        if (selected === null) return "bg-sky-200 hover:bg-sky-300";
        if (choice === current.answer) return "bg-green-300";
        if (choice === selected) return "bg-red-300";
        return "bg-sky-200";
    }



    return (
        <main className="flex min-h-screen flex-col items-center gap-8 bg-sky-100 px-6 py-16 text-center text-blue-900">
            <Link
                to="/"
                className="fixed top-4 left-4 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
                Back to home
            </Link>

            <h1 className="text-5xl font-bold text-blue-950">Practice Questions</h1>

            {finished ? (
                <>
                    <p className="text-2xl font-semibold text-blue-950">
                        You got {score} out of {questions.length} correct!
                    </p>
                    <div className="flex gap-3">
                        <button
                            onClick={handleTryAgain}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                        >
                            Try again
                        </button>
                        {nextPassage && (
                            <button
                                onClick={handleNextPassage}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                            >
                                Next
                            </button>
                        )}
                    </div>
                    {!nextPassage && <p className="text-2xl font-semibold text-blue-950">All done!</p>}
                </>
            ) : (
                <>
                    <p className="text-lg">
                        Question {index + 1} of {questions.length}
                    </p>

                    <p className="text-2xl font-semibold text-blue-950">{current.question}</p>

                    {answeredWrong && (
                        <div className="flex w-full max-w-xl flex-col gap-3">
                            <div className="rounded-2xl border-2 border-gray-200 bg-white p-6 text-left shadow-sm">
                                <p className="mb-3 text-lg font-semibold text-blue-950">
                                    Correct answer: {current.answer}
                                </p>
                                <div
                                    ref={typingRef}
                                    tabIndex={0}
                                    onKeyDown={handleKeyDown}
                                    onFocus={() => setFocused(true)}
                                    onBlur={() => setFocused(false)}
                                    className="cursor-text rounded-lg font-mono text-2xl leading-relaxed whitespace-pre-wrap outline-none"
                                >
                                    {Array.from(explanation).map((char, i) => (
                                        <Character
                                            key={i}
                                            char={char}
                                            typedChar={typed[i]}
                                            isBlank={isBlank[i]}
                                            isCursor={i === typed.length}
                                        />
                                    ))}
                                </div>
                            </div>
                            {!isComplete && (
                                <p className="text-gray-500">
                                    {focused
                                        ? "Type the sentence above to continue"
                                        : "Click the text to continue typing"}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex w-full max-w-xl flex-col gap-3">
                        {current.choices.map((choice) => (
                            <button
                                key={choice}
                                onClick={() => handleChoice(choice)}
                                disabled={selected !== null}
                                className={`w-full rounded-lg px-6 py-3 text-lg text-blue-950 transition-colors ${choiceColor(choice)}`}
                            >
                                {choice}
                            </button>
                        ))}
                    </div>

                    {selected === null && (
                        <button
                            onClick={() => setSelected(DONT_KNOW)}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                        >
                            I don't know
                        </button>
                    )}

                    {canGoNext && (
                        <button
                            onClick={handleNext}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                        >
                            {isLast ? "See results" : "Next"}
                        </button>
                    )}
                </>
            )}
        </main>
    );
}
