import ErrorBox from "../components/ErrorBox.jsx";
import Loading from "./Loading.jsx";

function Field({ label, value, onChange, inputMode = "text", alert = false }) {
  return (
    <div>
      <label className={"mb-1 block text-sm " + (alert ? "font-semibold text-alert" : "text-stone-700")}>{label}</label>
      <input
        value={value}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand"
      />
    </div>
  );
}

export default function Check({ fields, setFields, busy, error, onBack, onConfirm }) {
  if (busy) return <Loading />;
  const set = (path, value) =>
    setFields((f) => {
      const next = { ...f, fake: { ...f.fake }, real: { ...f.real } };
      if (path.length === 1) next[path[0]] = value;
      else next[path[0]][path[1]] = value;
      return next;
    });

  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">Check the values below. You can change any field. Empty fields can stay empty.</p>

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 md:p-6">
        <h2 className="font-semibold text-brand">Report</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Report date" value={fields.report_date} onChange={(v) => set(["report_date"], v)} />
          <Field label="Mill name" value={fields.mill_name} onChange={(v) => set(["mill_name"], v)} />
          <Field label="Bilty number" value={fields.bilty_no} onChange={(v) => set(["bilty_no"], v)} />
          <Field label="Vehicle number" value={fields.vehicle_no} onChange={(v) => set(["vehicle_no"], v)} />
          <Field label="Number of sugar bags" value={fields.bags} onChange={(v) => set(["bags"], v)} inputMode="numeric" />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-alert/40 bg-white p-4 md:p-6">
        <h2 className="font-semibold text-alert">Fake buyer</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name" value={fields.fake.name} onChange={(v) => set(["fake", "name"], v)} alert />
          <Field label="CNIC" value={fields.fake.cnic} onChange={(v) => set(["fake", "cnic"], v)} inputMode="numeric" alert />
          <Field label="Mobile" value={fields.fake.mobile} onChange={(v) => set(["fake", "mobile"], v)} inputMode="numeric" alert />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 md:p-6">
        <h2 className="font-semibold text-brand">Real buyer</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name" value={fields.real.name} onChange={(v) => set(["real", "name"], v)} />
          <Field label="CNIC" value={fields.real.cnic} onChange={(v) => set(["real", "cnic"], v)} inputMode="numeric" />
          <Field label="Mobile" value={fields.real.mobile} onChange={(v) => set(["real", "mobile"], v)} inputMode="numeric" />
          <Field label="City" value={fields.real.city} onChange={(v) => set(["real", "city"], v)} />
        </div>
      </section>

      <ErrorBox message={error} />

      <div className="grid gap-3 md:grid-cols-2">
        <button onClick={onBack} className="rounded-lg border border-stone-300 bg-white px-4 py-3 text-base font-semibold text-stone-900">
          Back
        </button>
        <button onClick={onConfirm} className="rounded-lg bg-brand px-4 py-3 text-base font-semibold text-white">
          Confirm and add
        </button>
      </div>
    </div>
  );
}
