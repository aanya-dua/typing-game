import { useMemo } from "react";
import { useTheme } from "../context/ThemeContext";

function makeRaindrops(count: number) {
    const drops = [];
    for (let i = 0; i < count; i++) {
        drops.push({
            left: `${Math.random() * 100}%`,
            height: 40 + Math.random() * 50,
            duration: 0.9 + Math.random() * 0.9,
            delay: -(Math.random() * 2),
            opacity: 0.25 + Math.random() * 0.35,
        });
    }
    return drops;
}

const BOKEH = [
    { size: 60, left: "10%", top: "55%", color: "rgba(255,180,84,0.30)", duration: 7 },
    { size: 90, left: "25%", top: "70%", color: "rgba(255,122,156,0.25)", duration: 9 },
    { size: 45, left: "40%", top: "60%", color: "rgba(100,200,200,0.25)", duration: 6 },
    { size: 75, left: "55%", top: "75%", color: "rgba(255,180,84,0.28)", duration: 8 },
    { size: 34, left: "65%", top: "50%", color: "rgba(255,122,156,0.22)", duration: 5 },
    { size: 80, left: "78%", top: "65%", color: "rgba(100,200,200,0.28)", duration: 10 },
    { size: 50, left: "88%", top: "55%", color: "rgba(255,180,84,0.25)", duration: 7 },
    { size: 65, left: "15%", top: "80%", color: "rgba(255,122,156,0.28)", duration: 8 },
    { size: 40, left: "50%", top: "85%", color: "rgba(100,200,200,0.22)", duration: 6 },
];

export default function LofiDecorations() {
    const { theme } = useTheme();
    const rain = useMemo(() => makeRaindrops(46), []);

    if (theme !== "lofi") return null;

    return (
        <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
            {/* Lamp glow */}
            <div
                className="absolute"
                style={{
                    top: "-10%",
                    right: "-10%",
                    width: "50%",
                    height: "50%",
                    background: "radial-gradient(circle at center, rgba(255,180,84,0.30), transparent 70%)",
                    animation: "lamp-pulse 7s ease-in-out infinite",
                }}
            />

            {/* Rain */}
            {rain.map((d, i) => (
                <div
                    key={i}
                    className="absolute"
                    style={{
                        left: d.left,
                        top: 0,
                        width: 1,
                        height: d.height,
                        background: `linear-gradient(to bottom, transparent, rgba(170,190,255,0.55))`,
                        opacity: d.opacity,
                        animation: `rain-fall ${d.duration}s linear infinite`,
                        animationDelay: `${d.delay}s`,
                    }}
                />
            ))}

            {/* Bokeh */}
            {BOKEH.map((b, i) => (
                <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                        left: b.left,
                        top: b.top,
                        width: b.size,
                        height: b.size,
                        background: b.color,
                        filter: "blur(9px)",
                        animation: `bokeh-fade ${b.duration}s ease-in-out infinite`,
                        animationDelay: `${-(i * 1.3)}s`,
                    }}
                />
            ))}
        </div>
    );
}
