type ResultsScreenProps = {
    accuracy: number; // 0 to 1
    wpm: number;
    onRetry: () => void;
    onGoToQuestions: () => void;
    questionsLoading?: boolean; // new practice questions are still being made
};

export default function ResultsScreen({ accuracy, wpm, onRetry, onGoToQuestions, questionsLoading }: ResultsScreenProps) {
    return (
        <div className="w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow)]">
            <div className="flex justify-center gap-12">
                <div>
                    <p className="text-4xl font-bold text-[var(--text)]">{Math.round(accuracy * 100)}%</p>
                    <p className="text-sm text-[var(--muted)]">accuracy</p>
                </div>
                <div>
                    <p className="text-4xl font-bold text-[var(--text)]">{wpm}</p>
                    <p className="text-sm text-[var(--muted)]">WPM</p>
                </div>
            </div>
            <div className="mt-6 flex justify-center gap-3">
                <button
                    onClick={onRetry}
                    className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
                >
                    Try again
                </button>
                <button
                    onClick={onGoToQuestions}
                    disabled={questionsLoading}
                    className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
                >
                    {questionsLoading ? "Generating new questions..." : "Go to practice questions"}
                </button>
            </div>
        </div>
    );
}
