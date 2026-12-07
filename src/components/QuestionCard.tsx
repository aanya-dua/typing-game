import type { Question } from "../types";

type QuestionCardProps = {
    number: number;
    question: Question;
    selectedIndex: number | null;
    submitted: boolean;
    onSelect: (optionIndex: number) => void;
};

const letters = ["A", "B", "C", "D"];

export default function QuestionCard({
    number,
    question,
    selectedIndex,
    submitted,
    onSelect,
}: QuestionCardProps) {
    const isCorrect = selectedIndex === question.correctIndex;

    function optionClasses(i: number): string {
        const base =
            "w-full rounded-lg border-2 px-4 py-3 text-left text-lg transition-colors duration-150";

        if (!submitted) {
            if (i === selectedIndex) return `${base} border-blue-500 bg-blue-100 text-blue-900`;
            return `${base} border-gray-200 bg-white text-blue-900 hover:bg-gray-100`;
        }

        if (i === question.correctIndex) return `${base} border-green-400 bg-green-100 text-green-900`;
        if (i === selectedIndex) return `${base} border-red-400 bg-red-100 text-red-900`;
        return `${base} border-gray-200 bg-gray-50 text-gray-400`;
    }

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="mb-4 text-lg font-semibold text-blue-900">
                {number}. {question.prompt}
            </p>

            <div className="flex flex-col gap-2">
                {question.options.map((option, i) => (
                    <button
                        key={i}
                        type="button"
                        disabled={submitted}
                        aria-pressed={i === selectedIndex}
                        onClick={() => onSelect(i)}
                        className={optionClasses(i)}
                    >
                        <span className="mr-2 font-semibold">{letters[i]}.</span>
                        {option}
                    </button>
                ))}
            </div>

            {submitted && (
                <div className="mt-4">
                    <p className={`font-semibold ${isCorrect ? "text-green-700" : "text-red-700"}`}>
                        {isCorrect ? "Correct" : "Incorrect"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">{question.explanation}</p>
                </div>
            )}
        </div>
    );
}
