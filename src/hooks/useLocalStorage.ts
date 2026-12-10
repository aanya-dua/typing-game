import { useEffect, useState } from "react";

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

    return [value, setValue] as const;
}