import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as issuesApi from "../api/issuesApi.js";
import { DEFAULT_FILTERS } from "../constants/issueConstants.js";
import { useDebouncedValue } from "./useDebouncedValue.js";

export function useIssuesWorkspace() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const debouncedSearch = useDebouncedValue(filters.search, 300);

  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState({
    loading: true,
    ok: false,
    status: "checking",
    database: "unknown",
  });

  const [loadingIssues, setLoadingIssues] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [issuesError, setIssuesError] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [mutatingId, setMutatingId] = useState(null);
  const [toast, setToast] = useState(null);

  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, tone = "success") => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const activeQuery = useMemo(
    () => ({
      search: debouncedSearch,
      status: filters.status,
      category: filters.category,
      priority: filters.priority,
      sortBy: filters.sortBy,
      order: filters.order,
    }),
    [
      debouncedSearch,
      filters.status,
      filters.category,
      filters.priority,
      filters.sortBy,
      filters.order,
    ]
  );

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        filters.search.trim() ||
          filters.status ||
          filters.category ||
          filters.priority
      ),
    [filters.search, filters.status, filters.category, filters.priority]
  );

  const checkHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, loading: true }));
    const result = await issuesApi.fetchHealth();
    setHealth({
      loading: false,
      ok: result.ok,
      status: result.status,
      database: result.database,
    });
  }, []);

  const loadIssues = useCallback(
    async ({ signal } = {}) => {
      setLoadingIssues(true);
      setIssuesError(null);
      try {
        const result = await issuesApi.fetchIssues(activeQuery, { signal });
        setIssues(result.data);
      } catch (error) {
        if (error.name === "AbortError") return;
        setIssuesError(error.message || "Failed to load issues.");
      } finally {
        if (!signal?.aborted) {
          setLoadingIssues(false);
        }
      }
    },
    [activeQuery]
  );

  const loadStats = useCallback(async ({ signal } = {}) => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const data = await issuesApi.fetchIssueStats({ signal });
      setStats(data);
    } catch (error) {
      if (error.name === "AbortError") return;
      setStatsError(error.message || "Failed to load dashboard statistics.");
    } finally {
      if (!signal?.aborted) {
        setLoadingStats(false);
      }
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    const controller = new AbortController();
    loadIssues({ signal: controller.signal });
    return () => controller.abort();
  }, [loadIssues]);

  useEffect(() => {
    const controller = new AbortController();
    loadStats({ signal: controller.signal });
    return () => controller.abort();
  }, [loadStats]);

  const refreshAll = useCallback(async () => {
    await Promise.all([checkHealth(), loadIssues(), loadStats()]);
  }, [checkHealth, loadIssues, loadStats]);

  const updateFilter = useCallback((field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }, []);

  const toggleSortOrder = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      order: prev.order === "asc" ? "desc" : "asc",
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      sortBy: prev.sortBy,
      order: prev.order,
    }));
  }, []);

  const createIssue = useCallback(
    async (payload) => {
      const created = await issuesApi.createIssue(payload);
      await Promise.all([loadIssues(), loadStats()]);
      showToast(`Created "${created.title}".`, "success");
      return created;
    },
    [loadIssues, loadStats, showToast]
  );

  const updateIssue = useCallback(
    async (id, updates) => {
      setMutatingId(id);
      try {
        const updated = await issuesApi.updateIssue(id, updates);
        await Promise.all([loadIssues(), loadStats()]);
        showToast(`Updated "${updated.title}".`, "success");
        return updated;
      } finally {
        setMutatingId(null);
      }
    },
    [loadIssues, loadStats, showToast]
  );

  const moveIssueStatus = useCallback(
    async (issue, nextStatus) => {
      if (!issue || issue.status === nextStatus) return issue;

      const previousIssues = issues;
      setMutatingId(issue.id);

      // Optimistic status update so Kanban feels immediate, with rollback on failure.
      setIssues((prev) =>
        prev.map((item) =>
          item.id === issue.id ? { ...item, status: nextStatus } : item
        )
      );

      try {
        const updated = await issuesApi.updateIssue(issue.id, {
          status: nextStatus,
        });
        await Promise.all([loadIssues(), loadStats()]);
        showToast("Issue status updated.", "success");
        return updated;
      } catch (error) {
        setIssues(previousIssues);
        showToast(error.message || "Could not update issue status.", "error");
        return null;
      } finally {
        setMutatingId(null);
      }
    },
    [issues, loadIssues, loadStats, showToast]
  );

  const removeIssue = useCallback(
    async (issue) => {
      setMutatingId(issue.id);
      try {
        await issuesApi.deleteIssue(issue.id);
        await Promise.all([loadIssues(), loadStats()]);
        showToast(`Deleted "${issue.title}".`, "success");
      } catch (error) {
        showToast(error.message || "Could not delete issue.", "error");
        throw error;
      } finally {
        setMutatingId(null);
      }
    },
    [loadIssues, loadStats, showToast]
  );

  return {
    issues,
    stats,
    health,
    filters,
    hasActiveFilters,
    loadingIssues,
    loadingStats,
    issuesError,
    statsError,
    mutatingId,
    toast,
    dismissToast,
    showToast,
    checkHealth,
    loadIssues,
    loadStats,
    refreshAll,
    updateFilter,
    toggleSortOrder,
    clearFilters,
    createIssue,
    updateIssue,
    moveIssueStatus,
    removeIssue,
  };
}
