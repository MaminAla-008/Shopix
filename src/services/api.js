const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : import.meta.env.VITE_API_URL || "https://backend-shopix.onrender.com";

export const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";

  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "string"
        ? data
        : data?.message || "Une erreur est survenue.";

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
};

export const registerUser = (payload) =>
  apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const loginUser = (payload) =>
  apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const loginWithGoogle = (idToken) =>
  apiRequest("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ idToken }),
  });

export const requestPasswordReset = (phone) =>
  apiRequest("/api/auth/password-reset/request", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });

export const confirmPasswordReset = (payload) =>
  apiRequest("/api/auth/password-reset/confirm", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const adminLogin = (payload) =>
  apiRequest("/api/auth/admin/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

const adminHeaders = (token) => ({
  Authorization: `Bearer ${token}`,
});

export const fetchUsers = (token) =>
  apiRequest("/api/auth/users", {
    headers: adminHeaders(token),
  });

export const deleteUser = (id, token) =>
  apiRequest(`/api/auth/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: adminHeaders(token),
  });

export const saveOrder = (payload, token) =>
  apiRequest("/api/auth/orders", {
    method: "POST",
    headers: adminHeaders(token),
    body: JSON.stringify(payload),
  });

export const fetchOrders = (token) =>
  apiRequest("/api/auth/admin/orders", {
    headers: adminHeaders(token),
  });

export const fetchMyOrders = (token) =>
  apiRequest("/api/auth/orders", {
    headers: adminHeaders(token),
  });

export const fetchProductAvailability = () =>
  apiRequest("/api/auth/products/availability");

export const fetchPaymentAlerts = (token) =>
  apiRequest("/api/auth/admin/payment-alerts", {
    headers: adminHeaders(token),
  });

export const resolveLatePaymentAlert = (id, action, token) =>
  apiRequest(`/api/auth/admin/payment-alerts/${encodeURIComponent(id)}/resolve`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify({ action }),
  });

export const syncAdminCatalog = (products, token) =>
  apiRequest("/api/auth/admin/catalog/sync", {
    method: "POST",
    headers: adminHeaders(token),
    body: JSON.stringify({ products }),
  });

export const fetchInventory = (token) =>
  apiRequest("/api/auth/admin/inventory", {
    headers: adminHeaders(token),
  });

export const updateProductStock = (id, stockOnHand, token) =>
  apiRequest(`/api/auth/admin/inventory/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify({ stock_on_hand: stockOnHand }),
  });

export const deleteOrder = (id, token) =>
  apiRequest(`/api/auth/admin/orders/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: adminHeaders(token),
  });

export const verifyOrderPayment = (id, token) =>
  apiRequest(`/api/auth/admin/orders/${encodeURIComponent(id)}/payment`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify({ status: "verified" }),
  });

export const updateOrderStatus = (id, status, token) =>
  apiRequest(`/api/auth/admin/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    headers: adminHeaders(token),
    body: JSON.stringify({ status }),
  });