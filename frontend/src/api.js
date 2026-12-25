const BASE = import.meta.env.VITE_API_URL || "";

function friendly(status, data) {
  if (status === 423) return "Too many wrong attempts. Please try again later.";
  if (status === 401) return data.detail || "Name or code is wrong.";
  if (status === 409) return data.detail || "This report is already recorded.";
  if (status === 502) return "Could not read the report. Your text is kept, please try again.";
  if (typeof data.detail === "string") return data.detail;
  return "Something went wrong. Please try again.";
}

export async function api(path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Network error. Your text is kept, please try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(friendly(res.status, data));
  return data;
}
