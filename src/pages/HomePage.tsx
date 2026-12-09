import { Link } from "react-router-dom";

export default function HomePage() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-sky-100 p-8 text-center text-blue-900">
            <h1 className="text-5xl font-bold text-blue-950">Type to Remember</h1>
            <p className="max-w-md text-lg">
                Study by typing. Fill in the blanks from memory.
            </p>
            <Link
                to="/workspace"
                className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700"
            >
                Start
            </Link>
        </main>
    );
}