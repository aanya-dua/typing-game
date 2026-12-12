import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { PassageRequest } from "../api/getPassage";
import LevelBadge from "../components/LevelBadge";

export default function CreatePage() {
    const [text, setText] = useState("");
    const navigate = useNavigate();
    const ready = text.trim().length >= 50;

    const [fileError, setFileError] = useState<string | null>(null);
    const [reading, setReading] = useState(false);

    function handleGenerate() {
        const request: PassageRequest = { sourceText: text, lengthChars: 800 };
        navigate("/passage", { state: request });
    }

    async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setFileError(null);
        setReading(true);
        try {
            const { extractText } = await import("../lib/extractText");
            const extracted = await extractText(file);
            if (extracted.length < 50) {
                setFileError("Could not find readable text in that file. Scanned PDFs are not supported yet.");
            } else {
                setText(extracted.slice(0, 30000));
            }
        } catch {
            setFileError("Could not read that file.");
        } finally {
            setReading(false);
            e.target.value = "";
        }
    }

    return (
        <main className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col gap-4 p-8">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Link to="/" className="text-sm text-[var(--accent-text)] hover:underline">&larr; Home</Link>
                    <h1 className="text-3xl font-bold text-[var(--text)]">Paste your notes</h1>
                </div>
                <LevelBadge />
            </div>
            <input
                type="file"
                accept=".pdf,.txt"
                onChange={handleFile}
                className="text-sm text-[var(--muted)] file:mr-4 file:rounded-[var(--radius)] file:border-0 file:bg-[var(--btn)] file:px-4 file:py-2 file:text-[var(--on-btn)]"
            />
            {reading && <p className="text-[var(--muted)]">Reading file...</p>}
            {fileError && <p className="text-[var(--wrong)]">{fileError}</p>}
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the material you want to study..."
                className="h-72 w-full rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--body)] outline-none focus:border-[var(--accent-text)]"
            />
            <button
                onClick={handleGenerate}
                disabled={!ready}
                className="self-start rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
            >
                Generate passage
            </button>
        </main>
    );
}
