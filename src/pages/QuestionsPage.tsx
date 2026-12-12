import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { practiceQuestions } from "../data/practiceQuestions";
import Character from "../components/Character";
import { useTyping } from "../hooks/useTyping";
import { getTarget, getBlankFlags } from "../lib/passageUtils";
import { getSavedPassages } from "../lib/passageStorage";
import LevelBadge from "../components/LevelBadge";
import type { PassageLocationState, QuestionsLocationState, ProgressLocationState } from "../types";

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

    // Concept data passed from PassagePage
    const concepts = state?.concepts;
    const blankResults = state?.blankResults;
    const blankConcepts = state?.blankConcepts;

    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [score, setScore] = useState(0);
    const [questionResults, setQuestionResults] = useState<boolean[]>([]);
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
        const correct = choice === current.answer;
        if (correct) setScore((s) => s + 1);
        setQuestionResults((prev) => [...prev, correct]);
    }

    function handleNext() {
        reset();
        if (isLast) {
            // If we have concept data, navigate to the progress page
            if (concepts && concepts.length > 0 && bookletId && passageId) {
                const progressState: ProgressLocationState = {
                    concepts,
                    blankConcepts: blankConcepts ?? [],
                    questionConcepts: questions.map((q) => q.concepts ?? []),
                    blankResults: blankResults ?? [],
                    questionResults,
                    bookletId,
                    passageId,
                    nextPassageId: nextPassage?.id,
                    nextPassage: nextPassage?.passage,
                };
                navigate("/progress", { state: progressState });
            } else {
                setFinished(true);
            }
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
        if (selected === null)
            return "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface2)]";
        if (choice === current.answer)
            return "border-[var(--correct-choice)] bg-[color-mix(in_srgb,var(--correct-choice)_12%,var(--surface))]";
        if (choice === selected)
            return "border-[var(--wrong)] bg-[color-mix(in_srgb,var(--wrong)_12%,var(--surface))]";
        return "border-[var(--border)] bg-[var(--surface)]";
    }

    return (
        <main className="relative z-10 flex min-h-screen flex-col items-center gap-8 px-6 py-16 text-center text-[var(--body)]">
            <div className="fixed top-4 left-4 z-20 flex items-center gap-3">
                <Link
                    to="/"
                    className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                >
                    Back to home
                </Link>
            </div>
            <div className="fixed top-4 right-4 z-20">
                <LevelBadge />
            </div>

            <h1 className="text-5xl font-bold text-[var(--text)]">Practice Questions</h1>

            {finished ? (
                <>
                    <p className="text-2xl font-semibold text-[var(--text)]">
                        You got {score} out of {questions.length} correct!
                    </p>
                    <div className="flex gap-3">
                        <button
                            onClick={handleTryAgain}
                            className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                        >
                            Try again
                        </button>
                        {nextPassage && (
                            <button
                                onClick={handleNextPassage}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                            >
                                Next
                            </button>
                        )}
                    </div>
                    {!nextPassage && <p className="text-2xl font-semibold text-[var(--text)]">All done!</p>}
                </>
            ) : (
                <>
                    <p className="text-lg text-[var(--question-counter)]">
                        Question {index + 1} of {questions.length}
                    </p>

                    <p className="text-2xl font-semibold text-[var(--text)]">{current.question}</p>

                    {answeredWrong && (
                        <div className="flex w-full max-w-xl flex-col gap-3">
                            <div className="rounded-[var(--radius-lg)] border-l-4 border-[var(--wrong)] bg-[var(--surface2)] p-6 text-left">
                                <p className="mb-3 text-lg font-semibold text-[var(--text)]">
                                    Correct answer: {current.answer}
                                </p>
                                <div
                                    ref={typingRef}
                                    tabIndex={0}
                                    onKeyDown={handleKeyDown}
                                    onFocus={() => setFocused(true)}
                                    onBlur={() => setFocused(false)}
                                    className="cursor-text text-[length:var(--passage-size)] leading-[var(--passage-lh)] whitespace-pre-wrap outline-none"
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
                                <p className="text-[var(--muted)]">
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
                                className={`w-full rounded-[var(--radius)] border-2 px-6 py-3 text-lg text-[var(--text)] transition-colors ${choiceColor(choice)}`}
                            >
                                {choice}
                            </button>
                        ))}
                    </div>

                    {selected === null && (
                        <button
                            onClick={() => setSelected(DONT_KNOW)}
                            className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                        >
                            I don't know
                        </button>
                    )}

                    {canGoNext && (
                        <button
                            onClick={handleNext}
                            className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                        >
                            {isLast ? "See results" : "Next"}
                        </button>
                    )}
                </>
            )}
        </main>
    );
}
