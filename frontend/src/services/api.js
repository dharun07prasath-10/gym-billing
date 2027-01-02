const RAW_API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://gym-billing-1.onrender.com';
const API_BASE = RAW_API_BASE.trim().replace(/\/+$/, '');

export const getApiUrl = (endpoint) => {
  const cleanEndpoint = (endpoint || '').trim();
  const normalizedEndpoint = cleanEndpoint.startsWith('/') ? cleanEndpoint : `/${cleanEndpoint}`;
  return `${API_BASE}${normalizedEndpoint}`;
};

export async function apiRequest(endpoint, options = {}) {
  const url = getApiUrl(endpoint);
  const token = localStorage.getItem('battle_token');

  const headers = {
    ...options.headers,
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);

    if (response.status === 401) {
      localStorage.removeItem('battle_token');
      localStorage.removeItem('battle_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      throw new Error('Session expired or unauthorized. Please log in again.');
    }

    if (!response.ok) {
      let errorMsg = 'An error occurred during API request.';
      try {
        const errJson = await response.json();
        errorMsg = errJson.detail || errJson.message || errorMsg;
      } catch (e) {
        // non-json response
      }
      throw new Error(errorMsg);
    }

    // Check if CSV or blob response
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/csv')) {
      return await response.blob();
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
}

export const api = {
  get: (endpoint, options) => apiRequest(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options) => apiRequest(endpoint, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body), ...options }),
  put: (endpoint, body, options) => apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(body), ...options }),
  delete: (endpoint, options) => apiRequest(endpoint, { method: 'DELETE', ...options }),
};

