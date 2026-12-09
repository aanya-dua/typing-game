import { useEffect, useState } from "react";

const MESSAGES = [
    "Reading your sources",
    "Picking out the key terms",
    "Writing your passage",
    "Hiding the blanks",
    "Drafting practice questions",
    "Almost there",
];

const TYPE_MS = 70; // delay between letters
const PAUSE_MS = 3000; // how long a finished message stays before the next

export default function LoadingScreen() {
    const [messageIndex, setMessageIndex] = useState(0);
    const [charCount, setCharCount] = useState(0);

    useEffect(() => {
        const full = MESSAGES[messageIndex];

        if (charCount < full.length) {
            // still typing this message: reveal one more letter
            const t = setTimeout(() => setCharCount((c) => c + 1), TYPE_MS);
            return () => clearTimeout(t);
        }
        if (messageIndex < MESSAGES.length - 1) {
            // finished: wait, then start the next message
            const t = setTimeout(() => {
                setMessageIndex((i) => i + 1);
                setCharCount(0);
            }, PAUSE_MS);
            return () => clearTimeout(t);
        }
        return undefined; // last message stays on screen
    }, [messageIndex, charCount]);

    const full = MESSAGES[messageIndex];
    const finishedTyping = charCount >= full.length;

    return (
        <main className="flex min-h-screen items-center justify-center bg-sky-100 px-6">
            <p className="relative text-center text-4xl font-bold whitespace-nowrap text-blue-900">
                {/* invisible copy reserves the final width, so the text doesn't shift as it types */}
                <span className="invisible">{full}...</span>
                <span className="absolute top-0 left-0 whitespace-nowrap">
                    {full.slice(0, charCount)}
                    {/* animated bouncing dots after phrase typed */}
                    {finishedTyping && (
                        <span className="ml-0.5 inline-flex">
                            {[0, 1, 2].map((i) => (
                                <span
                                    key={i}
                                    className="inline-block animate-bounce"
                                    style={{ animationDelay: `${i * 150}ms` }}
                                >
                                    .
                                </span>
                            ))}
                        </span>
                    )}
                </span>
            </p>
        </main>
    );
}