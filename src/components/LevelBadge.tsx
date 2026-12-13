import { useLocalStorage } from "../hooks/useLocalStorage";
import { getLevel } from "../lib/gamification";
import type { ConceptCard } from "../types";

export default function LevelBadge() {
    const [cards] = useLocalStorage<ConceptCard[]>("typing-game:cards", []);
    const level = getLevel(cards.length);

    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--on-accent)]">
            Lv {level}
        </span>
    );
}
