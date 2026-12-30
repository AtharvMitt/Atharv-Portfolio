export type AdminRequest = <T>(path: string, method?: "GET" | "POST" | "PATCH" | "PUT", body?: unknown) => Promise<T>;

export function makeRequest(expired: () => void): AdminRequest {
  return async (path, method = "GET", body) => {
    const response = await fetch(`/api/admin/${path}`, {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 401 && path !== "login") expired();
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(result?.error || "Could not reach the inbox. Try again.");
    return result;
  };
}

export function errorText(error: unknown) {
  return error instanceof Error && error.name === "Error" ? error.message : "Connection interrupted. Please try again.";
}
