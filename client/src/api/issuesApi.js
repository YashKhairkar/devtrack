const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(
  /\/+$/,
  ""
);

export class ApiError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR", details = [] } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const { body, headers, ...rest } = options;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      "Unable to reach the DevTrack API. Ensure the backend server is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const err = payload?.error;
    throw new ApiError(
      err?.message || `Request failed with status ${response.status}`,
      {
        status: response.status,
        code: err?.code || "HTTP_ERROR",
        details: Array.isArray(err?.details) ? err.details : [],
      }
    );
  }

  if (!payload?.data || typeof payload.data !== "object") {
    throw invalidResponse();
  }
  return payload;
}

function invalidResponse() {
  return new ApiError("Unexpected response from the DevTrack API. Please retry.", {
    code: "INVALID_RESPONSE",
  });
}

function buildQueryString(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value).trim());
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function fetchHealth() {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/health`);
  } catch {
    return { status: "unreachable", database: "disconnected", ok: false };
  }

  try {
    const payload = await response.json();
    return {
      status: payload?.status || "unknown",
      database: payload?.database || "disconnected",
      timestamp: payload?.timestamp || null,
      ok: response.ok && payload?.status === "ok" && payload.database === "connected",
    };
  } catch {
    return { status: "unknown", database: "disconnected", ok: false };
  }
}

export async function fetchIssues(filters = {}, { signal } = {}) {
  const query = buildQueryString(filters);
  const payload = await request(`/issues${query}`, { signal });
  if (!Array.isArray(payload.data) || payload.data.some((issue) => !issue?.id)) {
    throw invalidResponse();
  }
  return { data: payload.data, total: payload.meta?.total ?? payload.data.length };
}

export async function fetchIssueStats({ signal } = {}) {
  const payload = await request("/issues/stats", { signal });
  const stats = payload.data;
  if (![stats.total, stats.completionRate, stats.openCritical].every(Number.isFinite)) {
    throw invalidResponse();
  }
  return stats;
}

export async function fetchIssueById(id, { signal } = {}) {
  const payload = await request(`/issues/${encodeURIComponent(id)}`, { signal });
  return payload?.data;
}

export async function createIssue(issueData) {
  const payload = await request("/issues", {
    method: "POST",
    body: issueData,
  });
  return payload?.data;
}

export async function updateIssue(id, updates) {
  const payload = await request(`/issues/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: updates,
  });
  return payload?.data;
}

export async function deleteIssue(id) {
  const payload = await request(`/issues/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return payload;
}
