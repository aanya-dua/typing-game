import { useTheme } from "../context/ThemeContext";

const WAVE1_PATH = "M0,60 C80,40 160,80 240,60 C320,40 400,80 480,60 C560,40 640,80 720,60 C800,40 880,80 960,60 C1040,40 1120,80 1200,60 C1280,40 1360,80 1440,60 L1440,120 L0,120 Z";
const WAVE2_PATH = "M0,70 C100,50 200,90 300,70 C400,50 500,90 600,70 C700,50 800,90 900,70 C1000,50 1100,90 1200,70 C1300,50 1400,90 1440,75 L1440,120 L0,120 Z";
// Static background wave — a broad smooth curve filling the bottom
const BG_WAVE_PATH = "M0,50 C240,10 480,70 720,40 C960,10 1200,60 1440,30 L1440,200 L0,200 Z";

const BUBBLES = [
    { size: 12, duration: 18, delay: -2, left: "12%" },
    { size: 9, duration: 22, delay: -8, left: "28%" },
    { size: 16, duration: 15, delay: -5, left: "42%" },
    { size: 22, duration: 25, delay: -12, left: "58%" },
    { size: 11, duration: 20, delay: -15, left: "70%" },
    { size: 18, duration: 28, delay: -20, left: "85%" },
    { size: 14, duration: 17, delay: -7, left: "35%" },
];

export default function OceanDecorations() {
    const { theme } = useTheme();
    if (theme !== "ocean") return null;

    return (
        <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
            {/* Static background wave fill */}
            <svg
                className="absolute bottom-0 w-full"
                style={{ height: "35vh" }}
                viewBox="0 0 1440 200"
                preserveAspectRatio="none"
            >
                <path d={BG_WAVE_PATH} fill="rgba(11,143,138,0.09)" />
                <path d="M0,90 C200,60 400,100 720,70 C1040,40 1250,80 1440,55 L1440,200 L0,200 Z" fill="rgba(56,189,248,0.07)" />
            </svg>

            {/* Wave 1 - teal */}
            <svg
                className="absolute bottom-0 h-28"
                style={{ width: "200%", animation: "wave-move 24s linear infinite" }}
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
            >
                <path d={WAVE1_PATH} fill="rgba(11,143,138,0.12)" />
            </svg>

            {/* Wave 2 - sky blue, reverse */}
            <svg
                className="absolute bottom-0 h-24"
                style={{ width: "200%", animation: "wave-move 34s linear infinite reverse" }}
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
            >
                <path d={WAVE2_PATH} fill="rgba(56,189,248,0.18)" />
            </svg>

            {/* Bubbles */}
            {BUBBLES.map((b, i) => (
                <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                        width: b.size,
                        height: b.size,
                        left: b.left,
                        bottom: 0,
                        border: "1px solid rgba(11,143,138,0.4)",
                        background: "rgba(255,255,255,0.4)",
                        animation: `bubble-rise ${b.duration}s linear infinite`,
                        animationDelay: `${b.delay}s`,
                    }}
                />
            ))}
        </div>
    );
}
