import { useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { PassageRequest } from "../api/getPassage";
import { useLocalStorage } from "../hooks/useLocalStorage";
import type { Booklet } from "../types";
import type { PassageLocationState, SavedPassage } from "../types";
import { passagesKey, generateSession, getPending, subscribePending, dismissPending } from "../lib/passageStorage";


const PASSAGE_MAX_WORDS = 3000;
const INSTRUCTIONS_MAX_WORDS = 150;

type Size = "short" | "medium" | "long";
const SIZE_CHARS: Record<Size, number> = { short: 400, medium: 800, long: 1500 };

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

    const { id } = useParams();
    const [booklets] = useLocalStorage<Booklet[]>("typing-game:booklets", []);
    const booklet = booklets.find((b) => b.id === id);

    const [sources, setSources] = useLocalStorage<Source[]>(`typing-game:sources:${id}`, []);
    const [passages, setPassages] = useLocalStorage<SavedPassage[]>(passagesKey(id ?? ""), []);
    // Passages the AI is still writing (or that failed), shown as cards until they are saved
    const pending = useSyncExternalStore(subscribePending, () => getPending(id ?? ""));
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

    const navigate = useNavigate();
    const [size, setSize] = useState<Size>("short");
    const [depth, setDepth] = useState(1);
    const [difficulty, setDifficulty] = useState(5);
    const [instructions, setInstructions] = useState("");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const selectedSources = sources.filter((s) => selectedIds.includes(s.id));
    const selectedWords = selectedSources.reduce((sum, s) => sum + s.words, 0);
    const instructionWords = countWords(instructions);
    const tooManySourceWords = selectedWords > PASSAGE_MAX_WORDS;
    const tooManyInstructionWords = instructionWords > INSTRUCTIONS_MAX_WORDS;
    const canCreate = selectedSources.length > 0 && !tooManySourceWords && !tooManyInstructionWords;

    function toggleSource(id: string) {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    }

    function createPassage() {
        if (!canCreate) return;
        const sourceText = selectedSources.map((s) => `--- ${s.name} ---\n${s.text}`).join("\n\n");
        const request: PassageRequest = {
            sourceText,
            lengthChars: SIZE_CHARS[size],
            focus: instructions.trim() || undefined,
            questionDifficulty: difficulty,
        };
        // Generate in the background and stay here; the passage appears as a card when it's ready
        if (id) generateSession(id, request, size, depth);
        setShowModal(false);
    }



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

    function openPassage(p: SavedPassage) {
        const state: PassageLocationState = { passage: p.passage, bookletId: id, passageId: p.id };
        navigate("/passage", { state });
    }

    function deletePassage(passageId: string) {
        setPassages((prev) => prev.filter((p) => p.id !== passageId));
    }

    type PassageGroup =
        | { type: "single"; passage: SavedPassage }
        | { type: "session"; sessionId: string; passages: SavedPassage[] };

    function groupPassages(list: SavedPassage[]): PassageGroup[] {
        const groups: PassageGroup[] = [];
        const sessionMap = new Map<string, SavedPassage[]>();
        for (const p of list) {
            if (!p.sessionId) {
                groups.push({ type: "single", passage: p });
            } else {
                let arr = sessionMap.get(p.sessionId);
                if (!arr) {
                    arr = [];
                    sessionMap.set(p.sessionId, arr);
                }
                arr.push(p);
            }
        }
        for (const [sessionId, passages] of sessionMap) {
            // Insert the session group at the position of its first passage
            const firstCreated = Math.min(...passages.map((p) => p.createdAt));
            const insertIdx = groups.findIndex(
                (g) => g.type === "single" && g.passage.createdAt > firstCreated,
            );
            const sessionGroup: PassageGroup = { type: "session", sessionId, passages };
            if (insertIdx === -1) groups.push(sessionGroup);
            else groups.splice(insertIdx, 0, sessionGroup);
        }
        return groups;
    }

    if (!booklet) {
        return (
            <main className="p-8">
                <p>Booklet not found.</p>
                <Link to="/booklets" className="text-blue-700 hover:underline">Back to booklets</Link>
            </main>
        );
    }

    return (
        <div className="flex min-h-screen bg-sky-100">
            {/* Left: sources */}

            <aside className="flex w-64 flex-col gap-3 border-r border-gray-300 bg-white p-4">
                <div className="flex items-center gap-4">
                    <Link to="/booklets" className="text-blue-700 hover:underline">&larr; All booklets</Link>
                </div>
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
                {passages.length === 0 && pending.length === 0 && (
                    <p className="text-gray-500">No passages yet. Create your first one below.</p>
                )}
                {[...pending].reverse().map((p) => (
                    <div key={p.id} className="relative rounded-3xl bg-blue-200 p-8">
                        {p.error && (
                            <button
                                onClick={() => dismissPending(id ?? "", p.id)}
                                className="absolute top-3 right-4 text-gray-500 hover:text-red-600"
                                aria-label="Dismiss"
                            >
                                x
                            </button>
                        )}
                        <p className="text-lg font-semibold text-blue-900">
                            {p.error
                                ? (p.depth ? "Some sections could not be created" : "Could not create this passage")
                                : (p.depth ? `Generating study session... ${p.completed ?? 0}/${p.total} sections ready` : "Generating...")}
                        </p>
                        <p className={`text-sm ${p.error ? "text-red-600" : "text-blue-800"}`}>
                            {p.error ?? p.size}
                        </p>
                    </div>
                ))}
                {groupPassages(passages).reverse().map((group) =>
                    group.type === "single" ? (
                        <div
                            key={group.passage.id}
                            onClick={() => openPassage(group.passage)}
                            className="relative cursor-pointer rounded-3xl bg-blue-200 p-8 transition-colors duration-150 hover:bg-blue-300"
                        >
                            <button
                                onClick={(e) => { e.stopPropagation(); deletePassage(group.passage.id); }}
                                className="absolute top-3 right-4 text-gray-500 hover:text-red-600"
                                aria-label={`Delete ${group.passage.name}`}
                            >
                                x
                            </button>
                            <p className="text-lg font-semibold text-blue-900">{group.passage.name}</p>
                            <p className="text-sm text-blue-800">
                                {group.passage.size} - {new Date(group.passage.createdAt).toLocaleDateString()}
                            </p>
                        </div>
                    ) : (
                        <div key={group.sessionId} className="rounded-3xl bg-blue-200 p-6">
                            <div className="mb-3 flex items-center justify-between">
                                <div>
                                    <p className="text-lg font-semibold text-blue-900">{group.passages[0].name}</p>
                                    <p className="text-sm text-blue-800">
                                        {group.passages.length} sections · {group.passages[0].size} - {new Date(group.passages[0].createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <button
                                    onClick={() => group.passages.forEach((p) => deletePassage(p.id))}
                                    className="text-gray-500 hover:text-red-600"
                                    aria-label="Delete session"
                                >
                                    x
                                </button>
                            </div>
                            <div className="flex flex-col gap-2">
                                {group.passages.map((p) => (
                                    <div
                                        key={p.id}
                                        onClick={() => openPassage(p)}
                                        className="cursor-pointer rounded-2xl bg-blue-100 px-5 py-3 transition-colors duration-150 hover:bg-blue-50"
                                    >
                                        <p className="text-sm font-medium text-blue-900">
                                            Section {(p.sectionIndex ?? 0) + 1}: {p.name}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ),
                )}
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

            {showModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/30">
                    <div className="relative flex max-h-[90vh] w-[36rem] max-w-[90vw] flex-col gap-4 overflow-y-auto rounded-3xl border-2 border-gray-300 bg-white p-8">
                        <button
                            onClick={() => navigate("/passage")}
                            className="absolute top-4 right-4 rounded-lg border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-100"
                        >
                            Use sample passage
                        </button>
                        <h2 className="text-center text-xl font-bold">Create New Passage</h2>
                        <div className="flex items-center gap-4">
                            <span>Size:</span>
                            {(["short", "medium", "long"] as Size[]).map((s) => (
                                <label key={s} className="flex items-center gap-1">
                                    <input type="radio" name="size" checked={size === s} onChange={() => setSize(s)} /> {s}
                                </label>
                            ))}
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label htmlFor="difficulty">Question difficulty:</label>
                                <span className="font-mono text-sm text-gray-600">{difficulty.toFixed(1)} / 10</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-gray-500">Easy</span>
                                <input
                                    id="difficulty"
                                    type="range"
                                    min={0}
                                    max={10}
                                    step={0.1}
                                    value={difficulty}
                                    onChange={(e) => setDifficulty(Number(e.target.value))}
                                    className="flex-1 accent-blue-600"
                                />
                                <span className="text-sm text-gray-500">Hard</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label htmlFor="depth">How in-depth:</label>
                                <span className="font-mono text-sm text-gray-600">{depth} section{depth !== 1 ? "s" : ""}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-gray-500">Quick</span>
                                <input
                                    id="depth"
                                    type="range"
                                    min={1}
                                    max={10}
                                    step={1}
                                    value={depth}
                                    onChange={(e) => setDepth(Number(e.target.value))}
                                    className="flex-1 accent-blue-600"
                                />
                                <span className="text-sm text-gray-500">Deep dive</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span>Sources to use:</span>
                            {sources.length === 0 && (
                                <p className="text-sm text-gray-400">Add a source in the sidebar first.</p>
                            )}
                            {sources.map((s) => (
                                <label key={s.id} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
                                    <input type="checkbox" checked={selectedIds.includes(s.id)} onChange={() => toggleSource(s.id)} />
                                    <span className="min-w-0 flex-1 truncate text-sm">{s.name}</span>
                                    <span className="text-xs text-gray-500">{s.words.toLocaleString()} words</span>
                                </label>
                            ))}
                            <p className={`text-sm ${tooManySourceWords ? "text-red-600" : "text-gray-500"}`}>
                                Using {selectedWords.toLocaleString()} / {PASSAGE_MAX_WORDS.toLocaleString()} words
                                {tooManySourceWords && " - deselect a source"}
                            </p>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span>Instructions for the AI (optional):</span>
                            <textarea
                                value={instructions}
                                onChange={(e) => setInstructions(e.target.value)}
                                placeholder="e.g. Focus on formulas and keep explanations simple"
                                className="h-28 w-full rounded-2xl border-2 border-gray-200 p-3 outline-none focus:border-blue-400"
                            />
                            <p className={`text-sm ${tooManyInstructionWords ? "text-red-600" : "text-gray-500"}`}>
                                {instructionWords} / {INSTRUCTIONS_MAX_WORDS} words
                            </p>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button onClick={() => setShowModal(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">
                                Cancel
                            </button>
                            <button
                                onClick={createPassage}
                                disabled={!canCreate}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
                            >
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