import { getHintText, getRevealOrder } from "../lib/passageUtils";

type HintBarProps = {
    answer: string;
    hintsUsed: number;
    answerShown: boolean;
    onHint: () => void;
    onAnswer: () => void;
};

// This component is fixed to the bottom of the screen and shows the hint and answer buttons, as well as the current hint or answer if applicable.
export default function HintBar({ answer, hintsUsed, answerShown, onHint, onAnswer }: HintBarProps) {
    const noMoreHints = answerShown || hintsUsed >= getRevealOrder(answer).length;

    let message: string | null = null;
    if (answerShown) message = answer;
    else if (hintsUsed > 0) message = getHintText(answer, hintsUsed);

    return (
        <div className="fixed inset-x-0 bottom-16 flex flex-col items-center gap-3">
            <div className="flex gap-3">
                <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onHint}
                    disabled={noMoreHints}
                    className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
                >
                    Hint
                </button>
                <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onAnswer}
                    disabled={answerShown}
                    className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
                >
                    Answer
                </button>
            </div>
            {message && (
                <p className="text-2xl tracking-widest whitespace-pre text-[var(--text)]" style={{ fontFamily: "var(--font)" }}>{message}</p>
            )}
        </div>
    );
}
