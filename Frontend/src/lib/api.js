/** Calls the API as the logged-in user. Throws an Error with a readable message and the status. */
export const apiRequest = async (path, { method = "GET", body } = {}) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message || "Something went wrong. Please try again later.");
    throw Object.assign(error, { status: response.status });
  }
  return data;
};
