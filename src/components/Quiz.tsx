import { useState } from "react";
import type { Question } from "../types";
import { getQuizScore, hasPassed } from "../lib/scoring";
import QuestionCard from "./QuestionCard";

type QuizProps = {
    questions: Question[];
    passThreshold?: number;
    onPass: () => void;
};

export default function Quiz({ questions, passThreshold = 0.8, onPass }: QuizProps) {
    const [answers, setAnswers] = useState<(number | null)[]>(() =>
        Array(questions.length).fill(null),
    );
    const [submitted, setSubmitted] = useState(false);

    const allAnswered = answers.every((a) => a !== null);
    const score = getQuizScore(questions, answers);
    const correctCount = Math.round(score * questions.length);
    const passed = hasPassed(score, passThreshold);

    function handleSelect(questionIndex: number, optionIndex: number) {
        if (submitted) return;
        setAnswers((prev) => {
            const next = [...prev];
            next[questionIndex] = optionIndex;
            return next;
        });
    }

    function handleSubmit() {
        setSubmitted(true);
    }

    function handleRetry() {
        setAnswers(Array(questions.length).fill(null));
        setSubmitted(false);
    }

    return (
        <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-bold text-blue-900">Quiz</h2>

            {questions.map((q, i) => (
                <QuestionCard
                    key={i}
                    number={i + 1}
                    question={q}
                    selectedIndex={answers[i]}
                    submitted={submitted}
                    onSelect={(optionIndex) => handleSelect(i, optionIndex)}
                />
            ))}

            {!submitted && (
                <div className="flex flex-col items-center gap-2">
                    <button
                        onClick={handleSubmit}
                        disabled={!allAnswered}
                        className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Submit
                    </button>
                    {!allAnswered && (
                        <p className="text-sm text-gray-500">Answer all questions to submit</p>
                    )}
                </div>
            )}

            {submitted && (
                <div className="flex flex-col items-center gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <p className="text-xl font-semibold text-blue-900">
                        {correctCount} of {questions.length} correct,{" "}
                        {Math.round(score * 100)}%
                    </p>
                    {passed ? (
                        <>
                            <p className="text-green-700">You passed!</p>
                            <button
                                onClick={onPass}
                                className="rounded-lg bg-green-600 px-6 py-3 text-lg text-white hover:bg-green-700"
                            >
                                Continue
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="text-red-700">
                                You need {Math.round(passThreshold * 100)}% to pass.
                            </p>
                            <button
                                onClick={handleRetry}
                                className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700"
                            >
                                Retry questions
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
