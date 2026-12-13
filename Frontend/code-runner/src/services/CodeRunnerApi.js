export async function runCodeApi(code, language, input = "") {
  const url = import.meta.env.VITE_BACKENDURL || "http://localhost:1729/run";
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
