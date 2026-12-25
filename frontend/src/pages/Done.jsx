export default function Done({ onAgain }) {
  return (
    <div className="space-y-6 rounded-xl border border-stone-200 bg-white p-6 text-center">
      <p className="text-xl font-semibold text-brand">Report added. Thank you.</p>
      <button onClick={onAgain} className="w-full rounded-lg bg-brand px-4 py-3 text-base font-semibold text-white">
        Submit another
      </button>
    </div>
  );
}
