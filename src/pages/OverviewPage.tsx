import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import type { Booklet, BookletIcon } from "../types";
import { passagesKey } from "../lib/passageStorage";
import LevelBadge from "../components/LevelBadge";
import BookletIconComponent, { ICON_LIST } from "../components/BookletIcon";

export default function OverviewPage() {
    const navigate = useNavigate();
    const [booklets, setBooklets] = useLocalStorage<Booklet[]>("typing-game:booklets", []);
    const [showNew, setShowNew] = useState(false);
    const [name, setName] = useState("");
    const [icon, setIcon] = useState<BookletIcon>("flask");

    function createBooklet() {
        const trimmed = name.trim();
        if (!trimmed) return;
        const booklet: Booklet = { id: crypto.randomUUID(), name: trimmed, icon, createdAt: Date.now() };
        setBooklets((prev) => [...prev, booklet]);
        setName("");
        setIcon("flask");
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
        <main className="relative z-10 min-h-screen p-10">
            <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Link to="/" className="text-sm text-[var(--accent-text)] hover:underline">&larr; Home</Link>
                    <h1 className="text-3xl font-bold text-[var(--page-title)]">Your Booklets</h1>
                </div>
                <LevelBadge />
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {booklets.map((b) => (
                    <div
                        key={b.id}
                        onClick={() => navigate(`/booklet/${b.id}`)}
                        className="relative cursor-pointer rounded-[var(--radius-lg)] border border-[var(--card-border)] bg-[var(--surface2)] p-8 shadow-[var(--shadow)] transition-colors duration-150 hover:brightness-95"
                    >
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                deleteBooklet(b.id);
                            }}
                            className="absolute top-3 right-4 text-[var(--muted)] hover:text-[var(--wrong)]"
                            aria-label={`Delete ${b.name}`}
                        >
                            x
                        </button>
                        <div className="flex items-center gap-4">
                            {b.icon && (
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--surface)]">
                                    <BookletIconComponent icon={b.icon} size={44} className="text-[var(--accent)]" />
                                </div>
                            )}
                            <div className="min-w-0">
                                <h2 className="text-xl font-bold text-[var(--text)]">{b.name}</h2>
                                <p className="mt-1 text-sm text-[var(--date-text)]">
                                    Created {new Date(b.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}

                <button
                    onClick={() => setShowNew(true)}
                    className="rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border)] p-8 text-lg text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--card-hover-text)]"
                >
                    + New booklet
                </button>
            </div>

            {showNew && (
                <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30">
                    <div className="flex w-[28rem] max-w-[90vw] flex-col gap-4 rounded-[var(--radius-lg)] border-2 border-[var(--border)] bg-[var(--surface)] p-8">
                        <h2 className="text-center text-xl font-bold text-[var(--text)]">New Booklet</h2>
                        <input
                            autoFocus
                            value={name}
                            onChange={(e) => setName(e.target.value.slice(0, 40))}
                            onKeyDown={(e) => e.key === "Enter" && createBooklet()}
                            maxLength={40}
                            placeholder="e.g. Physics: Momentum"
                            className="rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--body)] outline-none focus:border-[var(--accent-text)]"
                        />

                        <div className="flex flex-col gap-2">
                            <span className="text-sm text-[var(--body)]">Choose an icon:</span>
                            <div className="grid grid-cols-4 gap-2">
                                {ICON_LIST.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => setIcon(item.id)}
                                        title={item.label}
                                        className={`flex flex-col items-center gap-1 rounded-[var(--radius)] border-2 px-2 py-3 transition-colors ${
                                            icon === item.id
                                                ? "border-[var(--accent)] bg-[var(--surface2)]"
                                                : "border-[var(--border)] hover:bg-[var(--surface2)]"
                                        }`}
                                    >
                                        <BookletIconComponent
                                            icon={item.id}
                                            size={24}
                                            className={icon === item.id ? "text-[var(--accent)]" : "text-[var(--muted)]"}
                                        />
                                        <span className={`text-xs ${icon === item.id ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>
                                            {item.label}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setShowNew(false);
                                    setName("");
                                    setIcon("flask");
                                }}
                                className="rounded-[var(--radius)] px-4 py-2 text-[var(--muted)] hover:bg-[var(--surface2)]"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={createBooklet}
                                disabled={!name.trim()}
                                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)] disabled:opacity-40"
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
