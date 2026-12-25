import ErrorBox from "../components/ErrorBox.jsx";
import Loading from "./Loading.jsx";

const hasUrdu = (s) => /[\u0600-\u06FF]/.test(s);

export default function Paste({ name, setName, code, setCode, text, setText, busy, error, onContinue }) {
  if (busy) return <Loading />;
  return (
    <form
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 md:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        onContinue();
      }}
    >
      <div>
        <label className="mb-1 block text-sm font-semibold" htmlFor="report">Paste the report</label>
        <textarea
          id="report"
          dir="auto"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="English, Urdu or mixed"
          className={
            "w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand " +
            (hasUrdu(text) ? "font-urdu" : "")
          }
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="name">Your name</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="code">Your code</label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base tracking-widest focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
      </div>
      <ErrorBox message={error} />
      <button type="submit" className="w-full rounded-lg bg-brand px-4 py-3 text-base font-semibold text-white">
        Continue
      </button>
    </form>
  );
}
