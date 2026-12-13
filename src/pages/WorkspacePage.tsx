import { useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { PassageRequest } from "../api/getPassage";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { AI_MODELS, DEFAULT_MODEL } from "../data/aiModels";
import type { Booklet, ConceptCard } from "../types";
import type { PassageLocationState, SavedPassage } from "../types";
import { passagesKey, generateSession, getPending, subscribePending, dismissPending } from "../lib/passageStorage";
import LevelBadge from "../components/LevelBadge";
import { Award } from "lucide-react";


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
    const [allCards] = useLocalStorage<ConceptCard[]>("typing-game:cards", []);
    const bookletCardCount = allCards.filter((c) => c.bookletId === id).length;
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
    const [numQuestions, setNumQuestions] = useState(5);
    const [passPercent, setPassPercent] = useState(70);
    // Remembered between visits, so the user picks a model once
    const [model, setModel] = useLocalStorage<string>("typing-game:model", DEFAULT_MODEL);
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
            numQuestions,
            passPercent,
            model: AI_MODELS.some((m) => m.id === model) ? model : DEFAULT_MODEL,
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
            <main className="p-8 text-[var(--body)]">
                <p>Booklet not found.</p>
                <Link to="/booklets" className="text-[var(--accent-text)] hover:underline">Back to booklets</Link>
            </main>
        );
    }

    return (
        <div className="relative z-10 flex min-h-screen">
            {/* Left: sources */}

            <aside className="flex w-64 flex-col gap-3 border-r border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2">
                    <Link to="/" className="text-sm text-[var(--accent-text)] whitespace-nowrap hover:underline">&larr; Home</Link>
                    <Link to="/booklets" className="text-sm text-[var(--accent-text)] whitespace-nowrap hover:underline">All booklets</Link>
                    <div className="ml-auto">
                        <LevelBadge />
                    </div>
                </div>
                <h2 className="text-center text-lg font-bold text-[var(--text)]">Uploads</h2>

                <div className="flex flex-col gap-2 overflow-y-auto">
                    {sources.length === 0 && (
                        <p className="text-center text-sm text-[var(--muted)]">No sources yet</p>
                    )}
                    {sources.map((s) => (
                        <div key={s.id} className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2">
                            <div className="min-w-0">
                                <p className="truncate text-sm text-[var(--body)]">{s.name}</p>
                                <p className="text-xs text-[var(--muted)]">{s.words.toLocaleString()} words</p>
                            </div>
                            <button
                                onClick={() => removeSource(s.id)}
                                className="text-[var(--muted)] hover:text-[var(--wrong)]"
                                aria-label={`Remove ${s.name}`}
                            >
                                x
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-auto flex flex-col gap-2">
                    {reading && <p className="text-xs text-[var(--muted)]">Reading file...</p>}
                    {uploadError && <p className="text-xs text-[var(--wrong)]">{uploadError}</p>}
                    <p className="text-xs text-[var(--muted)]">Pages: {pagesUsed}/{maxPages} max</p>
                    <button
                        onClick={() => setShowTextModal(true)}
                        disabled={wordsLeft <= 0}
                        className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
                    >
                        Add Text
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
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
                    <p className="text-[var(--muted)]">No sessions yet. Create your first one below.</p>
                )}
                {groupPassages(passages).map((group) =>
                    group.type === "single" ? (
                        <div
                            key={group.passage.id}
                            onClick={() => openPassage(group.passage)}
                            className="relative cursor-pointer rounded-[var(--radius-lg)] border border-[var(--card-border)] bg-[var(--surface2)] p-8 shadow-[var(--shadow)] transition-colors duration-150 hover:brightness-95"
                        >
                            <button
                                onClick={(e) => { e.stopPropagation(); deletePassage(group.passage.id); }}
                                className="absolute top-3 right-4 text-[var(--muted)] hover:text-[var(--wrong)]"
                                aria-label={`Delete ${group.passage.name}`}
                            >
                                x
                            </button>
                            <div className="flex items-center gap-2">
                                {group.passage.completedAt && <span className="text-[var(--accent)]" title="Completed">&#10003;</span>}
                                <p className="text-lg font-semibold text-[var(--text)]">{group.passage.name}</p>
                            </div>
                            <p className="text-sm text-[var(--faint)]">
                                {group.passage.size} - {new Date(group.passage.createdAt).toLocaleDateString()}
                            </p>
                        </div>
                    ) : (
                        <div key={group.sessionId} className="rounded-[var(--radius-lg)] border border-[var(--card-border)] bg-[var(--surface2)] p-6 shadow-[var(--shadow)]">
                            <div className="mb-3 flex items-center justify-between">
                                <div>
                                    <p className="text-lg font-semibold text-[var(--text)]">{group.passages[0].name}</p>
                                    <p className="text-sm text-[var(--faint)]">
                                        {group.passages.filter((p) => p.completedAt).length}/{group.passages.length} passages done · {group.passages[0].size} - {new Date(group.passages[0].createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <button
                                    onClick={() => group.passages.forEach((p) => deletePassage(p.id))}
                                    // padding enlarges the clickable area; the negative margin keeps the x where it was
                                    className="-m-3 p-3 leading-none text-[var(--muted)] hover:text-[var(--wrong)]"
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
                                        className="cursor-pointer rounded-[var(--radius)] bg-[var(--surface)] px-5 py-3 transition-colors duration-150 hover:brightness-95"
                                    >
                                        <div className="flex items-center gap-2">
                                            {p.completedAt && <span className="text-[var(--accent)]" title="Completed">&#10003;</span>}
                                            <p className="text-sm font-medium text-[var(--text)]">
                                                Passage {(p.sectionIndex ?? 0) + 1}: {p.name}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ),
                )}
                {pending.map((p) => (
                    <div key={p.id} className="relative rounded-[var(--radius-lg)] bg-[var(--surface2)] p-8">
                        {p.error && (
                            <button
                                onClick={() => dismissPending(id ?? "", p.id)}
                                className="absolute top-3 right-4 text-[var(--muted)] hover:text-[var(--wrong)]"
                                aria-label="Dismiss"
                            >
                                x
                            </button>
                        )}
                        <p className="text-lg font-semibold text-[var(--text)]">
                            {p.error
                                ? (p.depth ? "Some passages could not be created" : "Could not create this session")
                                : (p.depth ? `Generating session... ${p.completed ?? 0}/${p.total} passages ready` : "Generating...")}
                        </p>
                        <p className={`text-sm ${p.error ? "text-[var(--wrong)]" : "text-[var(--body)]"}`}>
                            {p.error ?? p.size}
                        </p>
                    </div>
                ))}
                <button
                    onClick={() => setShowModal(true)}
                    className="rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-10 text-center text-lg text-[var(--muted)] hover:bg-[var(--surface)]"
                >
                    + Create New Session
                </button>
            </main>

            {/* Right: cards earned */}
            <aside className="flex w-72 flex-col gap-3 border-l border-[var(--border)] bg-[var(--surface)] p-4">
                <h2 className="text-center text-lg font-bold text-[var(--text)]">
                    Cards Earned
                    {bookletCardCount > 0 && (
                        <span className="ml-2 text-sm font-normal text-[var(--muted)]">({bookletCardCount})</span>
                    )}
                </h2>
                <div className="flex flex-col gap-2 overflow-y-auto">
                    {bookletCardCount === 0 && (
                        <p className="text-center text-sm text-[var(--muted)]">No cards yet. Study passages to earn cards!</p>
                    )}
                    {allCards
                        .filter((c) => c.bookletId === id)
                        .sort((a, b) => b.earnedAt - a.earnedAt)
                        .map((card) => (
                            <div
                                key={card.id}
                                className="flex items-center gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface2)] px-3 py-2"
                            >
                                <Award size={18} className="shrink-0 text-[var(--accent)]" />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-[var(--text)]">{card.conceptName}</p>
                                    <p className="text-xs text-[var(--muted)]">Solid</p>
                                </div>
                            </div>
                        ))}
                </div>
            </aside>

            {showModal && (
                <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30">
                    <div className="relative flex max-h-[90vh] w-[36rem] max-w-[90vw] flex-col gap-4 overflow-y-auto rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-8">
                        <button
                            onClick={() => navigate("/passage")}
                            className="absolute top-4 right-4 rounded-[var(--radius)] border border-[var(--border)] px-3 py-1 text-xs text-[var(--muted)] hover:bg-[var(--surface2)]"
                        >
                            Use sample passage
                        </button>
                        <h2 className="text-center text-xl font-bold text-[var(--text)]">Create New Session</h2>
                        <div className="flex items-center justify-between gap-4 text-[var(--body)]">
                            <label htmlFor="aiModel">AI model:</label>
                            <select
                                id="aiModel"
                                value={model}
                                onChange={(e) => setModel(e.target.value)}
                                className="rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--body)] outline-none focus:border-[var(--accent-text)]"
                            >
                                {AI_MODELS.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.label} ({m.note})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-4 text-[var(--body)]">
                            <span>Size:</span>
                            {(["short", "medium", "long"] as Size[]).map((s) => (
                                <label key={s} className="flex items-center gap-1">
                                    <input type="radio" name="size" checked={size === s} onChange={() => setSize(s)} /> {s}
                                </label>
                            ))}
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between text-[var(--body)]">
                                <label htmlFor="difficulty">Question difficulty:</label>
                                <span className="text-sm text-[var(--muted)]">{difficulty.toFixed(1)} / 10</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-[var(--muted)]">Easy</span>
                                <input
                                    id="difficulty"
                                    type="range"
                                    min={0}
                                    max={10}
                                    step={0.1}
                                    value={difficulty}
                                    onChange={(e) => setDifficulty(Number(e.target.value))}
                                    className="flex-1 accent-[var(--accent)]"
                                />
                                <span className="text-sm text-[var(--muted)]">Hard</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between text-[var(--body)]">
                                <label htmlFor="numQuestions">Questions per set:</label>
                                <span className="text-sm text-[var(--muted)]">
                                    {numQuestions} question{numQuestions !== 1 ? "s" : ""}
                                </span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-[var(--muted)]">1</span>
                                <input
                                    id="numQuestions"
                                    type="range"
                                    min={1}
                                    max={10}
                                    step={1}
                                    value={numQuestions}
                                    onChange={(e) => setNumQuestions(Number(e.target.value))}
                                    className="flex-1 accent-[var(--accent)]"
                                />
                                <span className="text-sm text-[var(--muted)]">10</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between text-[var(--body)]">
                                <label htmlFor="passPercent">Correct answers needed to move on:</label>
                                <span className="text-sm text-[var(--muted)]">{passPercent}%</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-[var(--muted)]">0%</span>
                                <input
                                    id="passPercent"
                                    type="range"
                                    min={0}
                                    max={100}
                                    step={5}
                                    value={passPercent}
                                    onChange={(e) => setPassPercent(Number(e.target.value))}
                                    className="flex-1 accent-[var(--accent)]"
                                />
                                <span className="text-sm text-[var(--muted)]">100%</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between text-[var(--body)]">
                                <label htmlFor="depth">How in-depth:</label>
                                <span className="text-sm text-[var(--muted)]">{depth} passage{depth !== 1 ? "s" : ""}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-[var(--muted)]">Quick</span>
                                <input
                                    id="depth"
                                    type="range"
                                    min={1}
                                    max={10}
                                    step={1}
                                    value={depth}
                                    onChange={(e) => setDepth(Number(e.target.value))}
                                    className="flex-1 accent-[var(--accent)]"
                                />
                                <span className="text-sm text-[var(--muted)]">Deep dive</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-[var(--body)]">Sources to use:</span>
                            {sources.length === 0 && (
                                <p className="text-sm text-[var(--muted)]">Add a source in the sidebar first.</p>
                            )}
                            {sources.map((s) => (
                                <label key={s.id} className="flex items-center gap-2 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2">
                                    <input type="checkbox" checked={selectedIds.includes(s.id)} onChange={() => toggleSource(s.id)} />
                                    <span className="min-w-0 flex-1 truncate text-sm text-[var(--body)]">{s.name}</span>
                                    <span className="text-xs text-[var(--muted)]">{s.words.toLocaleString()} words</span>
                                </label>
                            ))}
                            <p className={`text-sm ${tooManySourceWords ? "text-[var(--wrong)]" : "text-[var(--muted)]"}`}>
                                Using {selectedWords.toLocaleString()} / {PASSAGE_MAX_WORDS.toLocaleString()} words
                                {tooManySourceWords && " - deselect a source"}
                            </p>
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-[var(--body)]">Instructions for the AI (optional):</span>
                            <textarea
                                value={instructions}
                                onChange={(e) => setInstructions(e.target.value)}
                                placeholder="e.g. Focus on formulas and keep explanations simple"
                                className="h-28 w-full rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-3 text-[var(--body)] outline-none focus:border-[var(--accent-text)]"
                            />
                            <p className={`text-sm ${tooManyInstructionWords ? "text-[var(--wrong)]" : "text-[var(--muted)]"}`}>
                                {instructionWords} / {INSTRUCTIONS_MAX_WORDS} words
                            </p>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button onClick={() => setShowModal(false)} className="rounded-[var(--radius)] px-4 py-2 text-[var(--muted)] hover:bg-[var(--surface2)]">
                                Cancel
                            </button>
                            <button
                                onClick={createPassage}
                                disabled={!canCreate}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
                            >
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* popup to add text as a source */}
            {showTextModal && (
                <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30">
                    <div className="flex w-[36rem] max-w-[90vw] flex-col gap-4 rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-8">
                        <h2 className="text-center text-xl font-bold text-[var(--text)]">Add Text</h2>
                        <input
                            value={textName}
                            onChange={(e) => setTextName(e.target.value)}
                            placeholder="Name (optional)"
                            className="rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--body)] outline-none focus:border-[var(--accent-text)]"
                        />
                        <textarea
                            value={textBody}
                            onChange={(e) => setTextBody(e.target.value)}
                            placeholder="Paste or type your notes..."
                            className="h-64 w-full rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--body)] outline-none focus:border-[var(--accent-text)]"
                        />
                        <p className={`text-sm ${textTooLong ? "text-[var(--wrong)]" : "text-[var(--muted)]"}`}>
                            {textWords.toLocaleString()} words ({Math.max(wordsLeft, 0).toLocaleString()} left in your library)
                            {textTooLong && " - too long, please shorten it"}
                        </p>
                        <div className="flex justify-end gap-3">
                            <button onClick={closeTextModal} className="rounded-[var(--radius)] px-4 py-2 text-[var(--muted)] hover:bg-[var(--surface2)]">
                                Cancel
                            </button>
                            <button
                                onClick={addTextSource}
                                disabled={!textReady}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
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
