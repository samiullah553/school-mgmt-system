// api.js
// Shared API helper for all frontend modules.
// API base comes from window.APP_CONFIG.API_BASE or is derived from current origin.
// const API_BASE = (window.APP_CONFIG && window.APP_CONFIG.API_BASE) || (window.location.origin + '/api');
// const API_BASE = "http://54.89.187.190:5000/api";
const API_BASE = "http://localhost:5001/api";

function _getAuthHeader() {
  const token = window.AUTH?.token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function _apiCall(endpoint, method = 'GET', data = null) {
  try {
    console.log(`[API] ${method} ${API_BASE}${endpoint}`);
    const headers = { 'Content-Type': 'application/json', ..._getAuthHeader() };
    const opts = { method, headers };
    if (data) opts.body = JSON.stringify(data);

    const res = await fetch(`${API_BASE}${endpoint}`, opts);

    // Handle unauthorized responses by clearing auth and returning to login
    if (res.status === 401) {
      if (window.clearAuthData) window.clearAuthData();
      if (window.nav) window.nav('auth');
    }

    // Always attempt to parse JSON so we can surface server messages
    let json = null;
    try { json = await res.json(); } catch (e) { /* non-JSON response */ }

    if (!res.ok) {
      const serverMsg = json?.error || json?.message || json || `HTTP ${res.status}`;
      const msg = typeof serverMsg === 'string' ? serverMsg : JSON.stringify(serverMsg);
      throw new Error(msg);
    }

    console.log('[API] response', endpoint, json);
    return json;
  } catch (err) {
    console.error(`[API] ${method} ${endpoint} failed:`, err.message);
    toast(err.message || 'API Error', 'e');
    return null;
  }
}

async function apiCreateSchool(name, code) {
  return _apiCall('/schools', 'POST', { name, code });
}

async function apiLogin(email, password, schoolId) {
  return _apiCall('/auth/login', 'POST', { email, password, schoolId });
}

async function apiRegister(email, password, name, role = 'student', schoolId) {
  return _apiCall('/auth/register', 'POST', { email, password, name, role, schoolId });
}

// // api.js
// // Shared API helper for all frontend modules.
// const API_BASE = "http://localhost:5001/api";

// async function _apiCall(endpoint, method = "GET", data = null) {
//   try {
//     console.log(`[API] ${method} ${API_BASE}${endpoint}`);

//     const opts = {
//       method,
//       headers: { "Content-Type": "application/json" }
//     };
//     if (data) opts.body = JSON.stringify(data);

//     const res = await fetch(`${API_BASE}${endpoint}`, opts);

//     // ✅ Read the response body first — even on error responses
//     // so we can show the real server error message
//     let json;
//     try {
//       json = await res.json();
//     } catch {
//       // Response wasn't JSON (e.g. HTML error page)
//       throw new Error(`HTTP ${res.status} — server returned non-JSON response`);
//     }

//     // ✅ If not ok, throw with the REAL server error message
//     if (!res.ok) {
//       const serverMsg =
//         json?.error     ||   // our controllers send { error: '...' }
//         json?.message   ||   // some frameworks send { message: '...' }
//         json?.details   ||   // validation details
//         `HTTP ${res.status}`;
//       throw new Error(
//         typeof serverMsg === 'string'
//           ? serverMsg
//           : JSON.stringify(serverMsg)
//       );
//     }

//     console.log("[API] response", endpoint, json);
//     return json;

//   } catch (err) {
//     console.error(`[API] ${method} ${endpoint} failed:`, err.message);

//     // ✅ Show the real error message in toast, not just "HTTP 400"
//     toast(`${err.message}`, "e");

//     return null;
//   }
// }