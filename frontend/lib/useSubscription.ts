"use client";
import { useState, useEffect, useCallback } from "react";
import { API_BASE_URL, apiFetch } from "./config";

export interface SubscriptionState {
  /** Effective reading access: true when subscriptions are disabled globally OR user has an active pass/staff role */
  isSubscribed: boolean;
  /** User's real personal pass/staff status (unaffected by global free mode) */
  hasRealSubscription: boolean;
  /** Global platform setting controlled from /editorial?tab=subscriptions */
  subscriptionEnabled: boolean;
  /** Official server-configured 6-month digital pass price in INR */
  priceInr: number;
  subscriptionEndDate: string | null;
  isStudent: boolean;
  isLoading: boolean;
}

const SUBSCRIPTION_ENABLED_KEY = "akam_subscription_enabled";
const SUBSCRIPTION_PRICE_KEY = "akam_subscription_price_inr";
const DEFAULT_PRICE_INR = 1;

const DEFAULT_SUBSCRIPTION_STATE: Omit<SubscriptionState, "isLoading"> = {
  isSubscribed: false,
  hasRealSubscription: false,
  subscriptionEnabled: true,
  priceInr: DEFAULT_PRICE_INR,
  subscriptionEndDate: null,
  isStudent: false,
};

function parsePrice(value: unknown): number {
  const num = Number(value);
  if (Number.isFinite(num) && num >= 1 && num <= 100000) {
    return Math.round(num);
  }
  return DEFAULT_PRICE_INR;
}

function readSubscriptionEnabledFromStorage(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_ENABLED_KEY);
    if (raw === "false") return false;
    return true;
  } catch {
    return true;
  }
}

function readPriceFromStorage(): number {
  if (typeof window === "undefined") return DEFAULT_PRICE_INR;
  try {
    return parsePrice(localStorage.getItem(SUBSCRIPTION_PRICE_KEY));
  } catch {
    return DEFAULT_PRICE_INR;
  }
}

function readFromLocalStorage(): Omit<SubscriptionState, "isLoading"> {
  if (typeof window === "undefined") {
    return {
      isSubscribed: false,
      hasRealSubscription: false,
      subscriptionEnabled: true,
      priceInr: DEFAULT_PRICE_INR,
      subscriptionEndDate: null,
      isStudent: false,
    };
  }
  const subscriptionEnabled = readSubscriptionEnabledFromStorage();
  const priceInr = readPriceFromStorage();
  try {
    const raw = localStorage.getItem("akam_user");
    const masikaPass = localStorage.getItem("akam_masika_pass") === "true";
    let isStudentApproved = false;
    const studentAppRaw = localStorage.getItem("akam_student_application");
    if (studentAppRaw) {
      try {
        const studentApp = JSON.parse(studentAppRaw);
        if (studentApp?.status === "APPROVED") {
          isStudentApproved = true;
        }
      } catch {}
    }

    if (!raw) {
      const realActive = masikaPass || isStudentApproved;
      return {
        isSubscribed: !subscriptionEnabled || realActive,
        hasRealSubscription: realActive,
        subscriptionEnabled,
        priceInr,
        subscriptionEndDate: null,
        isStudent: isStudentApproved,
      };
    }

    const user = JSON.parse(raw);
    const roleUpper = (user?.role || "").toUpperCase();
    const isEditorOrAdmin = ["ADMIN", "EDITOR", "EDITORIAL", "CHIEF_EDITOR", "STAFF_EDITOR"].includes(roleUpper);
    if (isEditorOrAdmin) {
      return {
        isSubscribed: true,
        hasRealSubscription: true,
        subscriptionEnabled,
        priceInr,
        subscriptionEndDate: null,
        isStudent: false,
      };
    }

    const endDate: string | null = user?.subscriptionEndDate ?? null;
    const status: string | null = user?.subscriptionStatus ?? null;

    // Explicit cancellation takes priority over cached local passes
    if (status === "CANCELLED") {
      return {
        isSubscribed: !subscriptionEnabled,
        hasRealSubscription: false,
        subscriptionEnabled,
        priceInr,
        subscriptionEndDate: endDate,
        isStudent: false,
      };
    }

    const isActive =
      status === "ACTIVE" && (endDate == null || new Date(endDate) > new Date());
    const realHasAccess = isActive || masikaPass || isStudentApproved;

    return {
      isSubscribed: !subscriptionEnabled || realHasAccess,
      hasRealSubscription: realHasAccess,
      subscriptionEnabled,
      priceInr,
      subscriptionEndDate: endDate,
      isStudent: isStudentApproved,
    };
  } catch {
    return {
      isSubscribed: !subscriptionEnabled,
      hasRealSubscription: false,
      subscriptionEnabled,
      priceInr,
      subscriptionEndDate: null,
      isStudent: false,
    };
  }
}

export function useSubscription(): SubscriptionState & {
  refreshSubscription: (silent?: boolean) => Promise<void>;
} {
  const [state, setState] = useState<Omit<SubscriptionState, "isLoading">>(
    DEFAULT_SUBSCRIPTION_STATE,
  );
  const [isLoading, setIsLoading] = useState(false);

  const refreshSubscription = useCallback(async (silent = false) => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("akam_token") : null;

    if (!silent) {
      setIsLoading(true);
    }

    try {
      // 1. Always fetch global subscription mode & price (works for guests too)
      let subscriptionEnabled = readSubscriptionEnabledFromStorage();
      let priceInr = readPriceFromStorage();
      try {
        const settingRes = await fetch(`${API_BASE_URL}/settings/subscription`, {
          cache: "no-store",
        });
        if (settingRes.ok) {
          const settingData = await settingRes.json();
          subscriptionEnabled = settingData?.enabled !== false;
          priceInr = parsePrice(settingData?.priceInr);
          localStorage.setItem(SUBSCRIPTION_ENABLED_KEY, String(subscriptionEnabled));
          localStorage.setItem(SUBSCRIPTION_PRICE_KEY, String(priceInr));
        }
      } catch {
        // Keep cached values if settings endpoint is temporarily unreachable
      }

      if (!token) {
        const local = readFromLocalStorage();
        setState({
          ...local,
          subscriptionEnabled,
          priceInr,
          isSubscribed: !subscriptionEnabled || local.hasRealSubscription,
        });
        return;
      }

      const res = await apiFetch(`${API_BASE_URL}/subscription/me`);
      if (res.ok) {
        const data = await res.json();
        if (typeof data.subscriptionEnabled === "boolean") {
          subscriptionEnabled = data.subscriptionEnabled;
          localStorage.setItem(SUBSCRIPTION_ENABLED_KEY, String(subscriptionEnabled));
        }
        if (data.priceInr !== undefined) {
          priceInr = parsePrice(data.priceInr);
          localStorage.setItem(SUBSCRIPTION_PRICE_KEY, String(priceInr));
        }

        // If cancelled or inactive, clear local pass flags
        if (!data.isActive) {
          localStorage.removeItem("akam_masika_pass");
          localStorage.removeItem("akam_pass_type");
          if (data.status === "CANCELLED") {
            const app = localStorage.getItem("akam_student_application");
            if (app) {
              try {
                const p = JSON.parse(app);
                p.status = "REJECTED";
                p.reviewNotes = "Scholar pass cancelled by editorial desk";
                localStorage.setItem("akam_student_application", JSON.stringify(p));
              } catch {}
            }
          }
        }
        // Merge real personal subscription state into localStorage user object (never fake ACTIVE when disabled globally)
        const raw = localStorage.getItem("akam_user");
        if (raw) {
          const user = JSON.parse(raw);
          const roleUpper = (user?.role || "").toUpperCase();
          const isEditorOrAdmin = ["ADMIN", "EDITOR", "EDITORIAL", "CHIEF_EDITOR", "STAFF_EDITOR"].includes(roleUpper);
          const effectiveActive = isEditorOrAdmin || data.isActive === true;
          const newStatus = effectiveActive ? "ACTIVE" : (data.status || (data.endDate ? "EXPIRED" : null));
          const newEndDate = isEditorOrAdmin ? null : (data.endDate ?? null);
          const newIsStudent = data.isStudent ?? false;

          if (
            user.subscriptionStatus !== newStatus ||
            user.subscriptionEndDate !== newEndDate ||
            user.isStudent !== newIsStudent
          ) {
            const updated = {
              ...user,
              subscriptionStatus: newStatus,
              subscriptionEndDate: newEndDate,
              isStudent: newIsStudent,
            };
            localStorage.setItem("akam_user", JSON.stringify(updated));
          }
        }
        const rawUser = localStorage.getItem("akam_user");
        const parsedRole = rawUser ? (JSON.parse(rawUser)?.role || "").toUpperCase() : "";
        const isEditor = ["ADMIN", "EDITOR", "EDITORIAL", "CHIEF_EDITOR", "STAFF_EDITOR"].includes(parsedRole);
        const realHasAccess = isEditor || data.isActive === true;

        setState({
          isSubscribed: !subscriptionEnabled || realHasAccess,
          hasRealSubscription: realHasAccess,
          subscriptionEnabled,
          priceInr,
          subscriptionEndDate: data.endDate ?? null,
          isStudent: data.isStudent ?? false,
        });
      } else {
        const local = readFromLocalStorage();
        setState({
          ...local,
          subscriptionEnabled,
          priceInr,
          isSubscribed: !subscriptionEnabled || local.hasRealSubscription,
        });
      }
    } catch {
      // Fallback to localStorage if server unreachable
      setState(readFromLocalStorage());
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  // 1. Hydrate from localStorage after mount (prevents SSR/client hydration mismatch),
  //    then re-validate silently in background for both guests and logged-in users.
  useEffect(() => {
    setState(readFromLocalStorage());
    refreshSubscription(true);
  }, [refreshSubscription]);

  // 2. Sync state on akam_user_updated & akam_subscription_refresh events
  useEffect(() => {
    const sync = () => setState(readFromLocalStorage());
    const handleRefreshEvent = () => {
      void refreshSubscription(true);
    };
    window.addEventListener("akam_user_updated", sync);
    window.addEventListener("akam_subscription_refresh", handleRefreshEvent);
    return () => {
      window.removeEventListener("akam_user_updated", sync);
      window.removeEventListener("akam_subscription_refresh", handleRefreshEvent);
    };
  }, [refreshSubscription]);

  // 3. Auto-sync silently on window focus / tab visibility
  useEffect(() => {
    const handleRevalidate = () => {
      refreshSubscription(true);
    };

    window.addEventListener("focus", handleRevalidate);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        handleRevalidate();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleRevalidate);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshSubscription]);

  return { ...state, isLoading, refreshSubscription };
}
