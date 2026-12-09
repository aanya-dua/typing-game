import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { PassageRequest } from "../api/getPassage";

export default function CreatePage() {
    const [text, setText] = useState("");
    const navigate = useNavigate();
    const ready = text.trim().length >= 50;

    function handleGenerate() {
        const request: PassageRequest = { sourceText: text, lengthChars: 800 };
        navigate("/passage", { state: request });
    }

    return (
        <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-4 p-8">
            <h1 className="text-3xl font-bold">Paste your notes</h1>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the material you want to study..."
                className="h-72 w-full rounded-2xl border-2 border-gray-200 p-4 outline-none focus:border-blue-400"
            />
            <button
                onClick={handleGenerate}
                disabled={!ready}
                className="self-start rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 disabled:opacity-40"
            >
                Generate passage
            </button>
        </main>
    );
}