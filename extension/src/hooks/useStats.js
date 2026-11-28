import { useState, useEffect, useCallback } from "react";
import { api } from "../services/api.js";

/**
 * Custom hook to fetch and synchronize live ERP statistics for KPI metric cards.
 */
export function useStats(dataSource = "live") {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getStats(dataSource);
      if (data.success && data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      console.warn("Failed to fetch live stats:", err);
      setError(err.message || "Failed to fetch live stats");
    } finally {
      setLoading(false);
    }
  }, [dataSource]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refreshStats: fetchStats
  };
}

