import { useRef, useState } from "react";

interface Source {
    id: string;
    name: string;
    text: string;
    words: number;
}

export default function WorkspacePage() {
    const [showModal, setShowModal] = useState(false);
    const LIBRARY_MAX_WORDS = 10000; // 20 "pages"
    const WORDS_PER_PAGE = 500;

    const [sources, setSources] = useState<Source[]>([]);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [reading, setReading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const totalWords = sources.reduce((sum, s) => sum + s.words, 0);
    const pagesUsed = Math.ceil(totalWords / WORDS_PER_PAGE);
    const maxPages = LIBRARY_MAX_WORDS / WORDS_PER_PAGE;

    const [showTextModal, setShowTextModal] = useState(false);
    const [textName, setTextName] = useState("");
    const [textBody, setTextBody] = useState("");

    const wordsLeft = LIBRARY_MAX_WORDS - totalWords;
    const textWords = countWords(textBody);
    const textTooLong = textWords > wordsLeft;
    const textReady = textWords >= 10 && !textTooLong;

    function closeTextModal() {
        setShowTextModal(false);
        setTextName("");
        setTextBody("");
    }

    function addTextSource() {
        if (!textReady) return;
        //adds text as a source
        setSources((prev) => [
            ...prev,
            {
                id: crypto.randomUUID(),
                name: textName.trim() || `Pasted text ${prev.length + 1}`,
                text: textBody.trim(),
                words: textWords,
            },
        ]);
        closeTextModal();
    }

    function countWords(text: string): number {
        return text.trim().split(/\s+/).filter(Boolean).length;
    }

    async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
        //gets array from files
        const files = Array.from(e.target.files ?? []);
        e.target.value = ""; // lets you pick the same file again
        if (files.length === 0) return;

        setUploadError(null);
        setReading(true);
        try {
            //tries to extract text from sources
            const { extractText } = await import("../lib/extractText");
            let running = totalWords;
            const added: Source[] = [];
            //loops through files to extract text
            for (const file of files) {
                const text = await extractText(file);
                const words = countWords(text);

                //exludes files with no readable text
                if (words < 10) {
                    setUploadError(`"${file.name}" has no readable text. Scanned PDFs are not supported yet.`);
                    continue;
                }
                //notifies above word limit
                if (running + words > LIBRARY_MAX_WORDS) {
                    setUploadError(`"${file.name}" would go over the ${LIBRARY_MAX_WORDS}-word limit.`);
                    continue;
                }
                running += words;
                added.push({ id: crypto.randomUUID(), name: file.name, text, words });
            }
            setSources((prev) => [...prev, ...added]);
        } catch {
            setUploadError("Could not read one of the files.");
        } finally {
            setReading(false);
        }
    }

    function removeSource(id: string) {
        setSources((prev) => prev.filter((s) => s.id !== id));
    }

    return (
        <div className="flex min-h-screen bg-sky-100">
            {/* Left: sources */}
            <aside className="flex w-64 flex-col gap-3 border-r border-gray-300 bg-white p-4">
                <h2 className="text-center text-lg font-bold">Uploads</h2>

                <div className="flex flex-col gap-2 overflow-y-auto">
                    {sources.length === 0 && (
                        <p className="text-center text-sm text-gray-400">No sources yet</p>
                    )}
                    {sources.map((s) => (
                        <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-gray-300 px-3 py-2">
                            <div className="min-w-0">
                                <p className="truncate text-sm">{s.name}</p>
                                <p className="text-xs text-gray-500">{s.words.toLocaleString()} words</p>
                            </div>
                            <button
                                onClick={() => removeSource(s.id)}
                                className="text-gray-400 hover:text-red-600"
                                aria-label={`Remove ${s.name}`}
                            >
                                x
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-auto flex flex-col gap-2">
                    {reading && <p className="text-xs text-gray-500">Reading file...</p>}
                    {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
                    <p className="text-xs text-gray-500">Pages: {pagesUsed}/{maxPages} max</p>
                    <button
                        onClick={() => setShowTextModal(true)}
                        disabled={wordsLeft <= 0}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
                    >
                        Add Text
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                    >
                        Upload Source
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.txt"
                        multiple
                        onChange={handleFiles}
                        className="hidden"
                    />
                </div>
            </aside>

            {/* Middle: passages */}
            <main className="flex flex-1 flex-col gap-6 p-8">
                <div className="rounded-3xl bg-blue-200 p-10 text-center text-lg">
                    Passage: [passage name] (long)
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="rounded-3xl border-2 border-dashed border-gray-400 p-10 text-center text-lg hover:bg-white/50"
                >
                    + Create New Passage
                </button>
            </main>

            {/* Right: summary */}
            <aside className="w-72 border-l border-gray-300 bg-white p-4">
                <h2 className="mb-3 text-center text-lg font-bold">AI Summary</h2>
                <div className="h-64 rounded-2xl border-2 border-gray-300 bg-sky-50 p-4 text-sm text-gray-500">
                    (summary here)
                </div>
                <h2 className="mt-6 text-center text-lg font-bold">Useful Links</h2>
            </aside>

            {/* popup to create a new passage*/}
            {showModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/30">
                    <div className="flex w-[28rem] flex-col gap-4 rounded-3xl border-2 border-gray-300 bg-white p-8">
                        <h2 className="text-center text-xl font-bold">Create New Passage</h2>
                        <div className="flex items-center gap-4">
                            <span>Size:</span>
                            {["short", "medium", "long"].map((s) => (
                                <label key={s} className="flex items-center gap-1">
                                    <input type="radio" name="size" defaultChecked={s === "short"} /> {s}
                                </label>
                            ))}
                        </div>
                        <label className="flex items-center gap-2">
                            <input type="checkbox" defaultChecked /> Include fill in the blanks
                        </label>
                        <label className="flex items-center gap-2">
                            <input type="checkbox" defaultChecked /> Quiz after
                        </label>
                        <label className="flex items-center gap-2">
                            <input type="checkbox" /> Multiple adaptive sections
                        </label>
                        <div className="flex justify-end gap-3">
                            <button onClick={() => setShowModal(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">
                                Cancel
                            </button>
                            <button onClick={() => setShowModal(false)} className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* popup to add text as a source */}
            {showTextModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/30">
                    <div className="flex w-[36rem] max-w-[90vw] flex-col gap-4 rounded-3xl border-2 border-gray-300 bg-white p-8">
                        <h2 className="text-center text-xl font-bold">Add Text</h2>
                        <input
                            value={textName}
                            onChange={(e) => setTextName(e.target.value)}
                            placeholder="Name (optional)"
                            className="rounded-lg border-2 border-gray-200 px-3 py-2 outline-none focus:border-blue-400"
                        />
                        <textarea
                            value={textBody}
                            onChange={(e) => setTextBody(e.target.value)}
                            placeholder="Paste or type your notes..."
                            className="h-64 w-full rounded-2xl border-2 border-gray-200 p-4 outline-none focus:border-blue-400"
                        />
                        <p className={`text-sm ${textTooLong ? "text-red-600" : "text-gray-500"}`}>
                            {textWords.toLocaleString()} words ({Math.max(wordsLeft, 0).toLocaleString()} left in your library)
                            {textTooLong && " - too long, please shorten it"}
                        </p>
                        <div className="flex justify-end gap-3">
                            <button onClick={closeTextModal} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">
                                Cancel
                            </button>
                            <button
                                onClick={addTextSource}
                                disabled={!textReady}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
                            >
                                Add
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}