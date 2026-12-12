import Character from "./Character";

type PassageProps = {
    target: string;
    isBlank: boolean[];
    typed: string;
    typable?: boolean[];
    hintRevealed?: Set<number>; // global character indices where the hint letter is shown
};

export default function Passage({ target, isBlank, typed, typable, hintRevealed }: PassageProps) {
    return (
        <div className="text-[length:var(--passage-size)] leading-[var(--passage-lh)] whitespace-pre-wrap">
            {Array.from(target).map((char, i) => (
                <Character
                    key={i}
                    char={char}
                    typedChar={typed[i]}
                    isBlank={isBlank[i]}
                    isCursor={i === typed.length}
                    autoFilled={typable !== undefined && !typable[i]}
                    hintChar={hintRevealed?.has(i) ? char : undefined}
                />
            ))}
        </div>
    );
}
