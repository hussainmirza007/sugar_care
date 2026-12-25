export default function DateFilter({ from, to, setFrom, setTo }) {
  const input = "ml-2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={input} /></label>
      <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={input} /></label>
      {(from || to) && (
        <button onClick={() => { setFrom(""); setTo(""); }} className="text-brand underline">Clear</button>
      )}
    </div>
  );
}
