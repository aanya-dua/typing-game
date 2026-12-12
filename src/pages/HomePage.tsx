import { Link } from "react-router-dom";
import ThemePicker from "../components/ThemePicker";
import LevelBadge from "../components/LevelBadge";

export default function HomePage() {
    return (
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center text-[var(--body)]">
            <div className="fixed top-4 right-4 z-20">
                <LevelBadge />
            </div>
            <h1 className="text-5xl font-bold text-[var(--text)]">Type to Remember</h1>
            <p className="max-w-md text-lg">
                Study by typing. Fill in the blanks from memory.
            </p>
            <Link
                to="/booklets"
                className="rounded-[var(--radius)] bg-[var(--btn)] px-4 py-2 text-[var(--on-btn)] hover:bg-[var(--btn-hover)]"
            >
                Start
            </Link>
            <ThemePicker variant="home" />
        </main>
    );
}
