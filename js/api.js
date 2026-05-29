// api.js
// Shared API helper for all frontend modules.
const API_BASE = 'http://localhost:5001/api';
async function _apiCall(endpoint, method='GET', data=null) {
  try {
    console.log(`[API] ${method} ${API_BASE}${endpoint}`);
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    if(data) opts.body = JSON.stringify(data);
    const res = await fetch(`${API_BASE}${endpoint}`, opts);
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    console.log('[API] response', endpoint, json);
    return json;
  } catch(err) {
    console.error(`API Error: ${err.message}`);
    toast(`API Error: ${err.message}`, 'e');
    return null;
  }
}
