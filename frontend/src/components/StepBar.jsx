const STEPS = ["Paste", "Check", "Done"];

export default function StepBar({ current }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold " +
                (done || active ? "bg-brand text-white" : "bg-stone-200 text-stone-600")
              }
            >
              {i + 1}
            </span>
            <span className={active ? "font-semibold text-stone-900" : "text-stone-600"}>{label}</span>
            {i < STEPS.length - 1 && <span className="ml-1 h-px flex-1 bg-stone-300" />}
          </li>
        );
      })}
    </ol>
  );
}
