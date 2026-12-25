export default function Table({ cols, rows, empty = "No records", onRowClick }) {
  if (!rows.length) return <p className="py-6 text-center text-stone-600">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-stone-100 text-stone-700">
          <tr>
            {cols.map((c) => (
              <th key={c.key} className="whitespace-nowrap px-3 py-2 font-semibold">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              className={"border-t border-stone-200 align-top " + (onRowClick ? "cursor-pointer hover:bg-stone-50" : "")}
            >
              {cols.map((c) => (
                <td key={c.key} className={"px-3 py-2 " + (c.wrap ? "min-w-[16rem] whitespace-pre-wrap" : "whitespace-nowrap")}>
                  {c.render ? c.render(r) : (r[c.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
