import { useEffect, useState } from "react";
import { adminGet, adminPatch, adminPost, downloadExport } from "./adminApi.js";
import Table from "./Table.jsx";
import DateFilter from "./DateFilter.jsx";

export const BTN = "rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60";
export const BTN2 = "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-900";
const INPUT = "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand";
const RED = "text-alert font-semibold";

function useLoad(path, pass, query) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const qkey = JSON.stringify(query || {});

  useEffect(() => {
    if (!path) return;
    let live = true;
    setErr("");
    adminGet(path, pass, query)
      .then((d) => live && setData(d))
      .catch((e) => live && setErr(e.message));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, pass, qkey, tick]);

  return { data, err, reload: () => setTick((t) => t + 1) };
}

function Status({ err, loaded }) {
  if (err) return <p role="alert" className="text-sm text-red-700">{err}</p>;
  if (!loaded) return <p className="text-sm text-stone-600">Loading...</p>;
  return null;
}

function Back({ onClick, label = "Back to list" }) {
  return <button className={BTN2} onClick={onClick}>{label}</button>;
}

export function Overview({ pass }) {
  const stats = useLoad("/api/admin/overview", pass);
  const latest = useLoad("/api/admin/reports", pass);
  const s = stats.data;
  const cards = s
    ? [
        ["Total reports", s.total_reports],
        ["Bags sold", s.bags_sold],
        ["Real buyers", s.real_buyers],
        ["Fake attempts", s.fake_attempts],
        ["Repeat alerts", s.repeat_alerts, true],
      ]
    : [];
  return (
    <div className="space-y-6">
      <Status err={stats.err} loaded={s} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map(([label, value, alert]) => (
          <div key={label} className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-xs text-stone-600">{label}</p>
            <p className={"mt-1 text-2xl font-bold " + (alert ? "text-alert" : "text-brand")}>{value}</p>
          </div>
        ))}
      </div>
      <section className="space-y-2">
        <h2 className="font-semibold">Latest entries</h2>
        <Table
          rows={(latest.data || []).slice(0, 10)}
          empty={latest.err || (latest.data ? "No entries yet" : "Loading...")}
          cols={[
            { key: "report_date", label: "Report date" },
            { key: "mill_name", label: "Mill" },
            { key: "bilty_no", label: "Bilty" },
            { key: "bags", label: "Bags" },
            { key: "added_by", label: "Added by" },
            { key: "created_at", label: "Added at" },
          ]}
        />
      </section>
    </div>
  );
}

export function Search({ pass }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const res = useLoad(term ? "/api/admin/search" : null, pass, { q: term });
  const d = res.data;

  const realCols = [
    { key: "report_date", label: "Date" },
    { key: "name", label: "Name" },
    { key: "cnic", label: "CNIC" },
    { key: "mobile", label: "Mobile" },
    { key: "city", label: "City" },
    { key: "mill_name", label: "Mill" },
    { key: "vehicle_no", label: "Vehicle" },
    { key: "bilty_no", label: "Bilty" },
    { key: "bags", label: "Bags" },
    { key: "till_date_total", label: "Till-date total" },
  ];
  const fakeCols = [
    { key: "report_date", label: "Date", render: (r) => <span className={RED}>{r.report_date}</span> },
    { key: "name", label: "Name", render: (r) => <span className={RED}>{r.name}</span> },
    { key: "cnic", label: "CNIC" },
    { key: "mobile", label: "Mobile" },
    { key: "mill_name", label: "Mill" },
    { key: "vehicle_no", label: "Vehicle" },
    { key: "bilty_no", label: "Bilty" },
    { key: "bags", label: "Bags tried" },
  ];

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }} className="flex gap-2">
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="CNIC, mobile or name"
          className={INPUT + " flex-1"}
        />
        <button type="submit" className={BTN}>Search</button>
      </form>
      {term && res.err && <p role="alert" className="text-sm text-red-700">{res.err}</p>}
      {term && !res.data && !res.err && <p className="text-sm text-stone-600">Searching...</p>}
      {d && !d.found && <p className="py-4 text-center font-semibold text-stone-700">Not in records</p>}
      {d && d.real.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold text-brand">Real purchases</h2>
          <Table cols={realCols} rows={d.real} />
        </section>
      )}
      {d && d.fake.length > 0 && (
        <section className="space-y-2">
          <h2 className={"font-semibold " + RED}>Fake attempts</h2>
          <Table cols={fakeCols} rows={d.fake} />
        </section>
      )}
    </div>
  );
}

export function RealBuyers({ pass }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sel, setSel] = useState(null); // { key, row }
  const query = { from, to };
  const list = useLoad("/api/admin/real-buyers", pass, query);
  const prof = useLoad(sel ? `/api/admin/real-buyers/${sel.key}` : null, pass, query);

  if (sel) {
    const h = sel.row;
    return (
      <div className="space-y-4">
        <Back onClick={() => setSel(null)} />
        <div className="grid gap-2 rounded-xl border border-stone-200 bg-white p-4 text-sm md:grid-cols-4">
          <p><span className="text-stone-600">Name:</span> <b>{h.name || "-"}</b></p>
          <p><span className="text-stone-600">CNIC:</span> <b>{h.cnic || "-"}</b></p>
          <p><span className="text-stone-600">Mobile:</span> <b>{h.mobile || "-"}</b></p>
          <p><span className="text-stone-600">City:</span> <b>{h.city || "-"}</b></p>
        </div>
        <DateFilter from={from} to={to} setFrom={setFrom} setTo={setTo} />
        <Status err={prof.err} loaded={prof.data} />
        {prof.data && (
          <Table
            rows={prof.data}
            empty="No purchases in this date range"
            cols={[
              { key: "report_date", label: "Date" },
              { key: "mill_name", label: "Mill" },
              { key: "vehicle_no", label: "Vehicle" },
              { key: "bilty_no", label: "Bilty" },
              { key: "bags", label: "Bags that day" },
              { key: "till_date_total", label: "Till-date total" },
            ]}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <DateFilter from={from} to={to} setFrom={setFrom} setTo={setTo} />
      <Status err={list.err} loaded={list.data} />
      {list.data && (
        <Table
          rows={list.data}
          onRowClick={(r) => setSel({ key: r.person_key, row: r })}
          cols={[
            { key: "name", label: "Name" },
            { key: "cnic", label: "CNIC" },
            { key: "mobile", label: "Mobile" },
            { key: "city", label: "City" },
            { key: "purchases", label: "Purchases" },
            { key: "total_bags", label: "Total bags" },
            { key: "last_date", label: "Last purchase" },
          ]}
        />
      )}
    </div>
  );
}

export function FakeBuyers({ pass }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sel, setSel] = useState(null);
  const query = { from, to };
  const list = useLoad("/api/admin/fake-buyers", pass, query);
  const prof = useLoad(sel ? `/api/admin/fake-buyers/${sel.key}` : null, pass, query);

  if (sel) {
    const h = sel.row;
    const mills = new Set((prof.data || []).map((r) => r.mill_name)).size;
    return (
      <div className="space-y-4">
        <Back onClick={() => setSel(null)} />
        <div className="grid gap-2 rounded-xl border border-alert/40 bg-white p-4 text-sm md:grid-cols-4">
          <p><span className="text-stone-600">Name:</span> <b className="text-alert">{h.name || "-"}</b></p>
          <p><span className="text-stone-600">CNIC:</span> <b>{h.cnic || "-"}</b></p>
          <p><span className="text-stone-600">Mobile:</span> <b>{h.mobile || "-"}</b></p>
          <p><span className="text-stone-600">Mills:</span> <b>{prof.data ? mills : "-"}</b></p>
        </div>
        <DateFilter from={from} to={to} setFrom={setFrom} setTo={setTo} />
        <Status err={prof.err} loaded={prof.data} />
        {prof.data && (
          <Table
            rows={prof.data}
            empty="No attempts in this date range"
            cols={[
              { key: "report_date", label: "Date", render: (r) => <span className={RED}>{r.report_date}</span> },
              { key: "mill_name", label: "Mill" },
              { key: "vehicle_no", label: "Vehicle" },
              { key: "bilty_no", label: "Bilty" },
              { key: "bags", label: "Bags tried" },
            ]}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <DateFilter from={from} to={to} setFrom={setFrom} setTo={setTo} />
      <Status err={list.err} loaded={list.data} />
      {list.data && (
        <Table
          rows={list.data}
          onRowClick={(r) => setSel({ key: r.person_key, row: r })}
          cols={[
            { key: "name", label: "Name", render: (r) => <span className={RED}>{r.name}</span> },
            { key: "cnic", label: "CNIC" },
            { key: "mobile", label: "Mobile" },
            { key: "attempts", label: "Attempts" },
            { key: "bags_tried", label: "Bags tried" },
            { key: "mills", label: "Mills" },
            { key: "last_date", label: "Last attempt" },
          ]}
        />
      )}
    </div>
  );
}

export function Reports({ pass }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const list = useLoad("/api/admin/reports", pass, { from, to });
  return (
    <div className="space-y-4">
      <DateFilter from={from} to={to} setFrom={setFrom} setTo={setTo} />
      <Status err={list.err} loaded={list.data} />
      {list.data && (
        <Table
          rows={list.data}
          cols={[
            { key: "report_date", label: "Date" },
            { key: "mill_name", label: "Mill" },
            { key: "bilty_no", label: "Bilty" },
            { key: "vehicle_no", label: "Vehicle" },
            { key: "bags", label: "Bags" },
            { key: "added_by", label: "Added by" },
            { key: "zone", label: "Zone" },
            { key: "created_at", label: "Added at" },
            {
              key: "original_text",
              label: "Original text",
              render: (r) => (
                <details>
                  <summary className="cursor-pointer text-brand">Show</summary>
                  <pre className="mt-2 max-w-md whitespace-pre-wrap text-xs">{r.original_text}</pre>
                </details>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export function Codes({ pass }) {
  const list = useLoad("/api/admin/codes", pass);
  const [count, setCount] = useState(10);
  const [zone, setZone] = useState("");
  const [mill, setMill] = useState("");
  const [person, setPerson] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function generate(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const r = await adminPost("/api/admin/codes", pass, {
        count: Number(count), zone, mill, person_name: person,
      });
      setMsg(`${r.created.length} codes created`);
      list.reload();
    } catch (ex) {
      setMsg(ex.message);
    } finally {
      setBusy(false);
    }
  }

  async function change(row, body) {
    setMsg("");
    try {
      await adminPatch(`/api/admin/codes/${row.id}`, pass, body);
      list.reload();
    } catch (ex) {
      setMsg(ex.message);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={generate} className="grid gap-3 rounded-xl border border-stone-200 bg-white p-4 md:grid-cols-5">
        <input type="number" min="1" max="500" value={count} onChange={(e) => setCount(e.target.value)} className={INPUT} placeholder="How many" />
        <input value={zone} onChange={(e) => setZone(e.target.value)} className={INPUT} placeholder="Zone" required />
        <input value={mill} onChange={(e) => setMill(e.target.value)} className={INPUT} placeholder="Mill" required />
        <input value={person} onChange={(e) => setPerson(e.target.value)} className={INPUT} placeholder="Person name (optional)" />
        <button type="submit" disabled={busy} className={BTN}>{busy ? "Generating..." : "Generate codes"}</button>
      </form>
      {msg && <p className="text-sm text-stone-700">{msg}</p>}
      <Status err={list.err} loaded={list.data} />
      {list.data && (
        <Table
          rows={list.data}
          cols={[
            { key: "code", label: "Code" },
            { key: "person_name", label: "Name", render: (r) => r.person_name || <span className="text-stone-500">not assigned</span> },
            { key: "zone", label: "Zone" },
            { key: "mill", label: "Mill" },
            { key: "reports", label: "Reports" },
            {
              key: "is_active",
              label: "Status",
              render: (r) => (r.is_active ? "Active" : <span className={RED}>Blocked</span>),
            },
            {
              key: "actions",
              label: "Actions",
              render: (r) => (
                <div className="flex gap-2">
                  <button className={BTN2} onClick={() => {
                    const name = window.prompt(`Person name for code ${r.code}`, r.person_name || "");
                    if (name && name.trim()) change(r, { person_name: name.trim() });
                  }}>Assign name</button>
                  <button className={BTN2} onClick={() => change(r, { is_active: !r.is_active })}>
                    {r.is_active ? "Block" : "Enable"}
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export function Alerts({ pass }) {
  const list = useLoad("/api/admin/alerts", pass);
  async function markSeen(id) {
    try {
      await adminPost(`/api/admin/alerts/${id}/seen`, pass, {});
      list.reload();
    } catch (ex) {
      window.alert(ex.message);
    }
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">
        Alerts appear when a CNIC or mobile recorded as a fake buyer shows up again. The app only shows the data; verify on the ground.
      </p>
      <Status err={list.err} loaded={list.data} />
      {list.data && (
        <Table
          rows={list.data}
          empty="No alerts"
          cols={[
            { key: "created_at", label: "Raised at" },
            { key: "role", label: "Role", render: (r) => <span className={r.role === "fake" ? RED : ""}>{r.role}</span> },
            { key: "name", label: "Name" },
            { key: "cnic", label: "CNIC" },
            { key: "mobile", label: "Mobile" },
            { key: "matched_on", label: "Matched on", render: (r) => <span className={RED}>{r.matched_on}</span> },
            { key: "report_date", label: "Report date" },
            { key: "mill_name", label: "Mill" },
            { key: "bilty_no", label: "Bilty" },
            {
              key: "seen",
              label: "",
              render: (r) => (r.seen ? "Seen" : <button className={BTN2} onClick={() => markSeen(r.id)}>Mark seen</button>),
            },
          ]}
        />
      )}
    </div>
  );
}

export function ExportPage({ pass }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    setBusy(true);
    setErr("");
    try {
      await downloadExport(pass, { from, to });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 md:p-6">
      <p className="text-sm text-stone-700">
        The Excel file has four sheets: Reports, Real buyers, Fake buyers and Alerts. Leave the dates empty to export everything.
      </p>
      <DateFilter from={from} to={to} setFrom={setFrom} setTo={setTo} />
      <button onClick={go} disabled={busy} className={BTN}>
        {busy ? "Preparing..." : "Download Excel"}
      </button>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
    </div>
  );
}
