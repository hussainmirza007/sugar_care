export default function Home({ onUser, onAdmin }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand">Sugar Record System</h1>
        <p className="mt-2 text-stone-600">Choose how you want to continue.</p>
      </div>
      <div className="grid gap-3">
        <button onClick={onUser} className="rounded-xl bg-brand px-4 py-4 text-left text-lg font-semibold text-white">
          User
          <span className="mt-1 block text-sm font-normal text-white/80">Submit a sugar report</span>
        </button>
        <button onClick={onAdmin} className="rounded-xl border border-stone-300 bg-white px-4 py-4 text-left text-lg font-semibold text-stone-900">
          Admin
          <span className="mt-1 block text-sm font-normal text-stone-600">Records, search and export</span>
        </button>
      </div>
    </div>
  );
}
