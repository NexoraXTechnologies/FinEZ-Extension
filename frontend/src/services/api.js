// Centralized TaxSoln Enterprise API Service
const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const api = {
  baseUrl: API_URL,

  async getHealth() {
    try {
      const res = await fetch(`${API_URL}/health`);
      return res.ok;
    } catch {
      return false;
    }
  },

  async getStats(dataSource = "live") {
    const res = await fetch(`${API_URL}/api/stats?dataSource=${dataSource}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch stats`);
    return await res.json();
  },

  async getExplorer(type = "grns", dataSource = "live") {
    const res = await fetch(`${API_URL}/api/explorer?type=${type}&dataSource=${dataSource}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch records`);
    return await res.json();
  },

  async getReconciliation(params = {}, dataSource = "live") {
    const query = new URLSearchParams({ dataSource, ...params }).toString();
    const res = await fetch(`${API_URL}/api/reconciliation?${query}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch reconciliation`);
    return await res.json();
  },

  async getTrace() {
    const res = await fetch(`${API_URL}/api/trace`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch telemetry`);
    return await res.json();
  },

  async sendChat({ question, history = [], dataSource = "live", signal }) {
    const res = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, history, dataSource }),
      signal
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to process AI chat request");
    }
    return data;
  },

  async transcribeAudio(base64Audio, mimeType = "audio/webm") {
    const res = await fetch(`${API_URL}/api/transcribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio: base64Audio, mimeType })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to transcribe audio");
    }
    return data.text || "";
  }
};

