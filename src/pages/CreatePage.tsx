import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { PassageRequest } from "../api/getPassage";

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
        <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-4 p-8">
            <h1 className="text-3xl font-bold">Paste your notes</h1>
            <input
                type="file"
                accept=".pdf,.txt"
                onChange={handleFile}
                className="text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-white hover:file:bg-blue-700"
            />
            {reading && <p className="text-gray-500">Reading file...</p>}
            {fileError && <p className="text-red-600">{fileError}</p>}
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the material you want to study..."
                className="h-72 w-full rounded-2xl border-2 border-gray-200 p-4 outline-none focus:border-blue-400"
            />
            <button
                onClick={handleGenerate}
                disabled={!ready}
                className="self-start rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
            >
                Generate passage
            </button>
        </main>
    );
}