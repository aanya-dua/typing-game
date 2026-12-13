// The Gemini models the user can pick when creating a session.
// Keep in step with ALLOWED_MODELS in api/passage.ts, which refuses any other model.
export const AI_MODELS = [
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", note: "best quality" },
    { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash", note: "balanced" },
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", note: "fastest" },
] as const;

export const DEFAULT_MODEL = AI_MODELS[0].id;
