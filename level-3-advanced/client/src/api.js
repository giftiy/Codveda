export class ApiError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Calls the API and returns the parsed response body. */
export async function api(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  // A proxy or gateway failure may not return JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ApiError(response.status, data?.error?.message ?? 'The server is not responding.', data?.error?.details);
  }
  return data;
}

/** Runs a GraphQL query and returns its data. */
export async function graphql(query, variables) {
  const { data, errors } = await api('/graphql', { method: 'POST', body: { query, variables } });
  if (errors) throw new ApiError(400, errors[0].message);
  return data;
}
