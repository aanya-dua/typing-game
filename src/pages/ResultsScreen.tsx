type ResultsScreenProps = {
    accuracy: number; // 0 to 1
    wpm: number;
    onRetry: () => void;
    onGoToQuestions: () => void;
    questionsLoading?: boolean; // new practice questions are still being made
};

export default function ResultsScreen({ accuracy, wpm, onRetry, onGoToQuestions, questionsLoading }: ResultsScreenProps) {
    return (
        <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
            <div className="flex justify-center gap-12">
                <div>
                    <p className="text-4xl font-bold">{Math.round(accuracy * 100)}%</p>
                    <p className="text-sm text-gray-500">accuracy</p>
                </div>
                <div>
                    <p className="text-4xl font-bold">{wpm}</p>
                    <p className="text-sm text-gray-500">WPM</p>
                </div>
            </div>
            <div className="mt-6 flex justify-center gap-3">
                <button
                    onClick={onRetry}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                    Try again
                </button>
                <button
                    onClick={onGoToQuestions}
                    disabled={questionsLoading}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
                >
                    {questionsLoading ? "Generating new questions..." : "Go to practice questions"}
                </button>
            </div>
        </div>
    );
}
