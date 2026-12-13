import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { practiceQuestions } from "../data/practiceQuestions";
import Character from "../components/Character";
import { useTyping } from "../hooks/useTyping";
import { getTarget, getBlankFlags } from "../lib/passageUtils";
import { getSavedPassages, saveAnswers } from "../lib/passageStorage";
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
    // Passages made together as one session share a sessionId; a one-passage session has none
    const nextInSameSession = Boolean(thisPassage?.sessionId && nextPassage?.sessionId === thisPassage.sessionId);
    // Share of questions needed to move on, chosen when the passage was created (older ones: none)
    const passPercent = thisPassage?.request?.passPercent ?? 0;

    // The user's saved choices for these questions (null = not answered yet), if they match this set
    const savedQuestions = thisPassage?.passage.questions;
    const sameQuestions =
        savedQuestions?.length === questions.length && savedQuestions.every((q, i) => q.question === questions[i].question);
    const savedAnswers = sameQuestions && thisPassage?.answers?.length === questions.length ? thisPassage.answers : undefined;
    const noAnswers = () => questions.map((): string | null => null);

    const [answers, setAnswers] = useState<(string | null)[]>(() => savedAnswers ?? noAnswers());
    // Questions answered on an earlier visit: shown as they were answered, to click through
    const [answeredBefore, setAnsweredBefore] = useState(
        () => new Set(answers.flatMap((a, i) => (a === null ? [] : [i]))),
    );
    // Start at the first unanswered question, or at the beginning if the whole set was done before
    const [index, setIndex] = useState(() => Math.max(0, answers.indexOf(null)));
    const [questionResults, setQuestionResults] = useState<boolean[]>([]);
    const [finished, setFinished] = useState(false);
    const [focused, setFocused] = useState(false);
    const typingRef = useRef<HTMLDivElement>(null);

    const current = questions[index];
    const selected = answers[index];
    const isLast = index === questions.length - 1;
    const isReviewing = answeredBefore.has(index);
    const alreadyDone = answeredBefore.size === questions.length;
    const answeredWrong = selected !== null && selected !== current.answer;
    const score = answers.filter((a, i) => a === questions[i].answer).length;

    // The explanation sentence as plain text, plus which characters are hidden as blanks
    const explanation = useMemo(() => getTarget(current.explanation), [current]);
    const isBlank = useMemo(() => getBlankFlags(current.explanation), [current]);
    // A wrong answer is retyped only when it is first made, not when looking back at it
    const mustType = answeredWrong && !isReviewing;
    const { typed, isComplete, handleKeyDown, reset } = useTyping(mustType ? explanation : "");

    // Put the cursor in the typing box as soon as it appears
    useEffect(() => {
        if (mustType) typingRef.current?.focus();
    }, [mustType]);

    const canGoNext = selected !== null && (!mustType || isComplete);

    // Once the Next button appears, scroll down to it in case a long question pushed it off screen
    const nextRowRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (canGoNext) nextRowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [canGoNext]);

    // Each new question starts at the top of the page
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [index]);
    // Whether the final score is high enough to move on (compared without rounding)
    const passed = score * 100 >= passPercent * questions.length;

    function handleChoice(choice: string) {
        const next = [...answers];
        next[index] = choice;
        setAnswers(next);
        if (bookletId && passageId) saveAnswers(bookletId, passageId, next);
        const correct = choice === current.answer;
        setQuestionResults((prev) => [...prev, correct]);
    }

    function handleNext() {
        reset();
        if (isLast) {
            // Below the pass mark: stay here on the results screen, where the only way on is "Try again".
            // The progress page marks the passage done and links to the next one, so it waits for a pass.
            if (!passed) {
                setFinished(true);
                return;
            }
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
        }
    }

    function handleRestart() {
        reset();
        setAnswers(noAnswers());
        setAnsweredBefore(new Set());
        setIndex(0);
        setFinished(false);
    }

    // Same passage again, with new questions made while the user retypes it.
    // Without a saved passage (the sample), the same questions just start over.
    function handleTryAgain() {
        if (!thisPassage) {
            handleRestart();
            return;
        }
        // Clear the old answers now, so if new questions can't be made the old ones start fresh
        if (bookletId) saveAnswers(bookletId, thisPassage.id, undefined);
        const passageState: PassageLocationState = {
            passage: thisPassage.passage,
            bookletId,
            passageId: thisPassage.id,
            newQuestions: true,
        };
        navigate("/passage", { state: passageState });
    }

    // Opens this passage again to retype, keeping its current questions
    function handleBackToPassage() {
        if (!thisPassage) return;
        const passageState: PassageLocationState = { passage: thisPassage.passage, bookletId, passageId: thisPassage.id };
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
            <div className="fixed top-4 left-4 z-20 flex flex-col items-start gap-2">
                {thisPassage && (
                    <button
                        onClick={handleBackToPassage}
                        className="rounded-[var(--radius)] bg-[var(--btn)] px-3 py-1.5 text-sm text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                    >
                        &larr; Back to passage
                    </button>
                )}
                {bookletId ? (
                    <Link
                        to={`/booklet/${bookletId}`}
                        className="rounded-[var(--radius)] bg-[var(--btn)] px-3 py-1.5 text-sm text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                    >
                        &larr; Back to booklet
                    </Link>
                ) : (
                    // The sample questions have no passage or booklet to go back to
                    <Link
                        to="/"
                        className="rounded-[var(--radius)] bg-[var(--btn)] px-3 py-1.5 text-sm text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                    >
                        &larr; Back to home
                    </Link>
                )}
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
                        {nextPassage && passed && (
                            <button
                                onClick={handleNextPassage}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                            >
                                {nextInSameSession ? "Next" : "Next session"}
                            </button>
                        )}
                    </div>
                    {!passed && (
                        <p className="text-2xl font-semibold text-[var(--text)]">
                            Answer {passPercent}% correct or above to move on. Try again with new questions.
                        </p>
                    )}
                    {passed && !nextPassage && (
                        <p className="text-2xl font-semibold text-[var(--text)]">All done with this booklet!</p>
                    )}
                    {passed && nextPassage && !nextInSameSession && (
                        <p className="text-2xl font-semibold text-[var(--text)]">All done with this session!</p>
                    )}
                </>
            ) : (
                <>
                    <p className="text-lg text-[var(--question-counter)]">
                        Question {index + 1} of {questions.length}
                    </p>

                    {/* Keeps the AI's line breaks. Questions with several lines are usually code, so they are
                        left-aligned in a code font, where every character is the same width and indents line up */}
                    <p
                        className={`whitespace-pre-wrap text-[var(--text)] ${current.question.includes("\n")
                            ? "w-full max-w-xl text-left font-mono text-xl"
                            : "text-2xl font-semibold"
                            }`}
                    >
                        {current.question}
                    </p>

                    {answeredWrong && (
                        <div className="flex w-full max-w-xl flex-col gap-3">
                            <div className="rounded-[var(--radius-lg)] border-l-4 border-[var(--wrong)] bg-[var(--surface2)] p-6 text-left">
                                <p className="mb-3 text-lg font-semibold text-[var(--text)]">
                                    Correct answer: {current.answer}
                                </p>
                                {isReviewing ? (
                                    // Already retyped on an earlier visit, so just show it
                                    <p className="text-[length:var(--passage-size)] leading-[var(--passage-lh)] whitespace-pre-wrap text-[var(--body)]">
                                        {explanation}
                                    </p>
                                ) : (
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
                                )}
                            </div>
                            {mustType && !isComplete && (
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

                    {(selected === null || isReviewing) && (
                        <button
                            onClick={() => handleChoice(DONT_KNOW)}
                            disabled={selected !== null}
                            className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] enabled:hover:bg-[var(--btn-hover)] disabled:opacity-40"
                        >
                            I don't know
                        </button>
                    )}

                    {alreadyDone && (
                        <div className="flex items-center gap-4">
                            <p className="text-[var(--muted)]">You've already done these questions. Generate new ones?</p>
                            <button
                                onClick={handleTryAgain}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                            >
                                Regenerate
                            </button>
                        </div>
                    )}

                    {selected !== null && (
                        <div ref={nextRowRef} className="flex items-center gap-4">
                            <p
                                className={`py-2 text-lg font-semibold ${selected === DONT_KNOW
                                    ? "text-[var(--text)]"
                                    : answeredWrong
                                        ? "text-[var(--wrong)]"
                                        : "text-[var(--correct-choice)]"
                                    }`}
                            >
                                {selected === DONT_KNOW ? "That's alright!" : answeredWrong ? "Incorrect." : "Correct!"}
                            </p>
                            {canGoNext && (
                                <button
                                    onClick={handleNext}
                                    className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                                >
                                    {isLast ? "See results" : "Next"}
                                </button>
                            )}
                        </div>
                    )}
                </>
            )}
        </main>
    );
}
