export default function JsonRawView({ data, maxHeight = "max-h-[450px]" }: { data: unknown; maxHeight?: string }) {
    return (
        <div className={`bg-slate-900 text-slate-100 rounded-xl border border-slate-800 p-4 font-mono text-xs overflow-auto shadow-inner ${maxHeight}`}>
            <pre className="text-emerald-300">{JSON.stringify(data, null, 2)}</pre>
        </div>
    );
}
