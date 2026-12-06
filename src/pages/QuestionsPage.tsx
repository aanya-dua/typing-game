import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { practiceQuestions } from "../data/practiceQuestions";
import Character from "../components/Character";
import { useTyping } from "../hooks/useTyping";

// Shown (and typed out) when the user picks a wrong answer, keyed by question text
const explanations: Record<string, string> = {
    "Momentum is velocity times: ___?":
        "Momentum is mass times velocity, so an object with more mass or more speed has more momentum.",
    "Because momentum has a direction, it is a: ___?":
        "Momentum is a vector quantity because it has both a size and a direction, just like velocity.",
    "The change in an object's momentum is called: ___?":
        "Impulse is the change in an object's momentum, and it is caused by a force acting on the object.",
    "Impulse is force times: ___?":
        "Impulse equals force times time, so a force that acts for longer gives a bigger impulse.",
    "On a force versus time graph, impulse is the: ___?":
        "Impulse is the area under a force versus time graph because that area equals force times time.",
    "If the net external force on a system is zero, its total momentum is: ___?":
        "Total momentum is conserved when the net external force is zero, because nothing outside the system can change it.",
    "In an elastic collision, momentum is conserved and so is: ___?":
        "Kinetic energy is also conserved in an elastic collision, like when two billiard balls bounce off each other.",
    "The most kinetic energy is lost in a collision when the objects: ___?":
        "The most kinetic energy is lost when the objects stick together, because that makes the collision perfectly inelastic.",
    "An object's center of mass sits closer to the: ___?":
        "The center of mass sits closer to the more massive part because it is a mass-weighted average position.",
    "When a person walks along a canoe on still water, the canoe moves: ___?":
        "The canoe moves in the opposite direction so that the center of mass of the person and canoe stays in place.",
};

export default function QuestionsPage() {
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const [focused, setFocused] = useState(false);
    const typingRef = useRef<HTMLDivElement>(null);

    const current = practiceQuestions[index];
    const isLast = index === practiceQuestions.length - 1;
    const answeredWrong = selected !== null && selected !== current.answer;

    const explanation =
        explanations[current.question] ?? `The correct answer is ${current.answer}.`;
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
                        You got {score} out of {practiceQuestions.length} correct!
                    </p>
                    <button
                        onClick={handleRestart}
                        className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700"
                    >
                        Try again
                    </button>
                </>
            ) : (
                <>
                    <p className="text-lg">
                        Question {index + 1} of {practiceQuestions.length}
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
                                            isBlank={false}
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

                    {canGoNext && (
                        <button
                            onClick={handleNext}
                            className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700"
                        >
                            {isLast ? "See results" : "Next"}
                        </button>
                    )}
                </>
            )}
        </main>
    );
}
