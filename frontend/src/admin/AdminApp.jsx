import { useState } from "react";
import { adminGet } from "./adminApi.js";
import {
  Overview, Search, RealBuyers, FakeBuyers, Reports, Codes, Alerts, ExportPage, BTN, BTN2,
} from "./pages.jsx";

const TABS = [
  ["overview", "Overview"],
  ["search", "Search"],
  ["real", "Real buyers"],
  ["fake", "Fake buyers"],
  ["reports", "All reports"],
  ["codes", "Codes"],
  ["alerts", "Alerts"],
  ["export", "Export"],
];

const VIEWS = {
  overview: Overview, search: Search, real: RealBuyers, fake: FakeBuyers,
  reports: Reports, codes: Codes, alerts: Alerts, export: ExportPage,
};

function Login({ onLogin }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function go(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await adminGet("/api/admin/overview", pw);
      onLogin(pw);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={go} className="mx-auto max-w-sm space-y-4 rounded-xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-bold text-brand">Admin login</h1>
      <div>
        <label htmlFor="pw" className="mb-1 block text-sm font-semibold">Password</label>
        <input
          id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </div>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button type="submit" disabled={busy || !pw} className={BTN + " w-full"}>
        {busy ? "Checking..." : "Login"}
      </button>
    </form>
  );
}

export default function AdminApp({ onExit }) {
  const [pass, setPass] = useState(null);
  const [tab, setTab] = useState("overview");

  if (!pass) return <Login onLogin={setPass} />;

  const View = VIEWS[tab];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-brand">Admin</h1>
        <button className={BTN2} onClick={onExit}>Exit</button>
      </div>
      <nav className="flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={
              "rounded-lg px-3 py-2 text-sm font-semibold " +
              (tab === id ? "bg-brand text-white" : "border border-stone-300 bg-white text-stone-800")
            }
          >
            {label}
          </button>
        ))}
      </nav>
      <View pass={pass} />
    </div>
  );
}
