import { useEffect, useState } from "react";

const CHANGE_EVENT = "typing-game:storage-changed";

// Call after writing to localStorage outside this hook, so pages showing that key re-read it
export function notifyStorageChanged(key: string) {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
}

export function useLocalStorage<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(() => {
        // runs once, when the component first loads
        try {
            const raw = localStorage.getItem(key);
            return raw !== null ? (JSON.parse(raw) as T) : initial;
        } catch {
            return initial;
        }
    });

    useEffect(() => {
        // runs every time the value changes
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            // storage is full or blocked: the app keeps working, it just can't save
        }
    }, [key, value]);

    useEffect(() => {
        // re-read when something else saved to this key (for example a passage finished generating)
        function handleChange(e: Event) {
            if ((e as CustomEvent<string>).detail !== key) return;
            try {
                const raw = localStorage.getItem(key);
                if (raw !== null) setValue(JSON.parse(raw) as T);
            } catch {
                // unreadable: keep what we have
            }
        }
        window.addEventListener(CHANGE_EVENT, handleChange);
        return () => window.removeEventListener(CHANGE_EVENT, handleChange);
    }, [key]);

    return [value, setValue] as const;
}
