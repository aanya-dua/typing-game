import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import type { Booklet } from "../types";
import { passagesKey } from "../lib/passageStorage";

export default function OverviewPage() {
    const navigate = useNavigate();
    const [booklets, setBooklets] = useLocalStorage<Booklet[]>("typing-game:booklets", []);
    const [showNew, setShowNew] = useState(false);
    const [name, setName] = useState("");

    function createBooklet() {
        const trimmed = name.trim();
        if (!trimmed) return;
        const booklet: Booklet = { id: crypto.randomUUID(), name: trimmed, createdAt: Date.now() };
        setBooklets((prev) => [...prev, booklet]);
        setName("");
        setShowNew(false);
        navigate(`/booklet/${booklet.id}`);
    }

    function deleteBooklet(id: string) {
        if (!window.confirm("Delete this booklet and its sources?")) return;
        setBooklets((prev) => prev.filter((b) => b.id !== id));
        localStorage.removeItem(`typing-game:sources:${id}`);
        localStorage.removeItem(passagesKey(id));
    }

    return (
        <main className="min-h-screen bg-sky-100 p-10">
            <h1 className="mb-8 text-3xl font-bold text-blue-900">Your Booklets</h1>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {booklets.map((b) => (
                    <div
                        key={b.id}
                        onClick={() => navigate(`/booklet/${b.id}`)}
                        className="relative cursor-pointer rounded-3xl bg-blue-200 p-8 transition-colors duration-150 hover:bg-blue-300"
                    >
                        <button
                            onClick={(e) => {
                                e.stopPropagation(); // don't also open the booklet
                                deleteBooklet(b.id);
                            }}
                            className="absolute top-3 right-4 text-gray-500 hover:text-red-600"
                            aria-label={`Delete ${b.name}`}
                        >
                            x
                        </button>
                        <h2 className="text-xl font-bold text-blue-900">{b.name}</h2>
                        <p className="mt-2 text-sm text-blue-800">
                            Created {new Date(b.createdAt).toLocaleDateString()}
                        </p>
                    </div>
                ))}

                <button
                    onClick={() => setShowNew(true)}
                    className="rounded-3xl border-2 border-dashed border-gray-400 p-8 text-lg hover:bg-white/50"
                >
                    + New booklet
                </button>
            </div>

            {showNew && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/30">
                    <div className="flex w-[28rem] max-w-[90vw] flex-col gap-4 rounded-3xl border-2 border-gray-300 bg-white p-8">
                        <h2 className="text-center text-xl font-bold">New Booklet</h2>
                        <input
                            autoFocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && createBooklet()}
                            placeholder="e.g. Physics: Momentum"
                            className="rounded-lg border-2 border-gray-200 px-3 py-2 outline-none focus:border-blue-400"
                        />
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setShowNew(false);
                                    setName("");
                                }}
                                className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={createBooklet}
                                disabled={!name.trim()}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
                            >
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}