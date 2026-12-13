function resolveExecutionUrl() {
  const raw = import.meta.env.DEV
    ? import.meta.env.VITE_BACKENDURL || import.meta.env.VITE_API_URL
    : import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKENDURL;

  const base = (raw || "http://localhost:1729/run").trim().replace(/\/+$/, "");
  if (base.endsWith("/run") || base.endsWith("/api/v1/executions")) {
    return base;
  }
  return `${base}/run`;
}

export async function runCodeApi(code, language, input = "") {
  const url = resolveExecutionUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, language, input }),
      signal: controller.signal
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        error: (data && data.error) || `Request failed with status ${res.status}`,
        line: (data && data.line) ?? null
      };
    }

    return data || { error: "Invalid response from server", line: null };
  } catch (err) {
    if (err && err.name === "AbortError") {
      return { error: "Request timed out while waiting for execution server.", line: null };
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
