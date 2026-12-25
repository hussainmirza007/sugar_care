const BASE = import.meta.env.VITE_API_URL || "";

function qs(query) {
  if (!query) return "";
  const s = new URLSearchParams(Object.entries(query).filter(([, v]) => v)).toString();
  return s ? "?" + s : "";
}

async function call(method, path, pass, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { "X-Admin-Password": pass, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Network error. Please try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : `Request failed (${res.status})`);
  }
  return data;
}

export const adminGet = (path, pass, query) => call("GET", path + qs(query), pass);
export const adminPost = (path, pass, body) => call("POST", path, pass, body ?? {});
export const adminPatch = (path, pass, body) => call("PATCH", path, pass, body);

export async function downloadExport(pass, query) {
  const res = await fetch(BASE + "/api/admin/export" + qs(query), {
    headers: { "X-Admin-Password": pass },
  });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = "sugar-records.xlsx";
  a.click();
  URL.revokeObjectURL(url);
}
