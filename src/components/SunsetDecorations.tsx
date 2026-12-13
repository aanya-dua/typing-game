import { useTheme } from "../context/ThemeContext";

const CLOUDS = [
    { width: 180, top: "8%", delay: 0, duration: 120 },
    { width: 140, top: "15%", delay: -40, duration: 95 },
    { width: 200, top: "22%", delay: -75, duration: 140 },
];

export default function SunsetDecorations() {
    const { theme } = useTheme();
    if (theme !== "sunset") return null;

    return (
        <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
            {/* Sun */}
            <div
                className="absolute left-1/2 -translate-x-1/2"
                style={{
                    bottom: "-140px",
                    width: 380,
                    height: 380,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, #fff3b8, #ffc46b 50%, #ff9a76)",
                    boxShadow: "0 0 140px 50px rgba(255,170,110,0.55)",
                    animation: "sun-bob 14s ease-in-out infinite",
                }}
            />

            {/* Hill 1 - lilac (behind hill 2) */}
            <svg className="absolute bottom-0 w-full h-32" viewBox="0 0 1440 120" preserveAspectRatio="none">
                <ellipse cx="720" cy="120" rx="900" ry="100" fill="rgba(176,128,222,0.30)" />
            </svg>

            {/* Hill 2 - deeper violet */}
            <svg className="absolute bottom-0 w-full h-24" viewBox="0 0 1440 100" preserveAspectRatio="none">
                <ellipse cx="600" cy="100" rx="800" ry="80" fill="rgba(120,78,200,0.28)" />
            </svg>

            {/* Clouds */}
            {CLOUDS.map((c, i) => (
                <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                        width: c.width,
                        height: c.width * 0.35,
                        top: c.top,
                        background: "rgba(255,255,255,0.55)",
                        filter: "blur(8px)",
                        animation: `cloud-drift ${c.duration}s linear infinite`,
                        animationDelay: `${c.delay}s`,
                    }}
                />
            ))}
        </div>
    );
}
