import { FlaskConical, Calculator, Globe, Landmark, Code, Palette, Lightbulb, GraduationCap } from "lucide-react";
import type { BookletIcon as IconId } from "../types";

const ICONS: Record<IconId, React.ComponentType<{ size?: number; className?: string }>> = {
    flask: FlaskConical,
    calculator: Calculator,
    globe: Globe,
    landmark: Landmark,
    code: Code,
    palette: Palette,
    lightbulb: Lightbulb,
    "graduation-cap": GraduationCap,
};

export const ICON_LIST: { id: IconId; label: string }[] = [
    { id: "flask", label: "Flask" },
    { id: "calculator", label: "Calculator" },
    { id: "globe", label: "Globe" },
    { id: "landmark", label: "Landmark" },
    { id: "code", label: "Code" },
    { id: "palette", label: "Palette" },
    { id: "lightbulb", label: "Lightbulb" },
    { id: "graduation-cap", label: "Graduation Cap" },
];

export default function BookletIconComponent({
    icon,
    size = 24,
    className = "",
}: {
    icon?: IconId;
    size?: number;
    className?: string;
}) {
    if (!icon) return null;
    const Icon = ICONS[icon];
    return <Icon size={size} className={className} />;
}
