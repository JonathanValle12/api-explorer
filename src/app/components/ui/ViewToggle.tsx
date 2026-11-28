export type ViewMode = "ui" | "json";

const ACCENT = {
    blue: "text-blue-600",
    yellow: "text-yellow-600",
} as const;

interface ViewToggleProps {
    mode: ViewMode;
    onChange: (mode: ViewMode) => void;
    accent?: keyof typeof ACCENT;
    visualLabel?: string;
}

export default function ViewToggle({ mode, onChange, accent = "blue", visualLabel = "Vista Visual" }: ViewToggleProps) {
    return (
        <div className="flex gap-1 text-xs font-medium shrink-0">
            <button
                onClick={() => onChange("ui")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    mode === "ui" ? `bg-white shadow-sm ${ACCENT[accent]} font-semibold` : "text-gray-600"
                }`}
            > {visualLabel} </button>
            <button
                onClick={() => onChange("json")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    mode === "json" ? "bg-slate-900 text-emerald-400 font-semibold shadow-sm" : "text-gray-600"
                }`}
            > JSON Raw </button>
        </div>
    );
}
