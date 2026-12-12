import Character from "./Character";

type PassageProps = {
    target: string;
    isBlank: boolean[];
    typed: string;
    typable?: boolean[];
};

export default function Passage({ target, isBlank, typed, typable }: PassageProps) {
    return (
        <div className="font-mono text-4xl leading-relaxed whitespace-pre-wrap">
            {Array.from(target).map((char, i) => (
                <Character
                    key={i}
                    char={char}
                    typedChar={typed[i]}
                    isBlank={isBlank[i]}
                    isCursor={i === typed.length}
                    autoFilled={typable !== undefined && !typable[i]}
                />
            ))}
        </div>
    );
}