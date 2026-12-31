"use client";

import { useEffect } from "react";

const BYPASS_EMAIL = "developer.megamind@gmail.com";

export default function ComingSoonBypassCheck() {
  useEffect(() => {
    let cancelled = false;

    const checkBypass = async () => {
      try {
        const token = localStorage.getItem("akam_token");
        const rawUser = localStorage.getItem("akam_user");
        if (!token || !rawUser) return;

        const user = JSON.parse(rawUser);
        const email = String(user?.email || "").trim().toLowerCase();
        if (email !== BYPASS_EMAIL) return;

        const res = await fetch("/api/preview-bypass", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        if (!cancelled && res.ok) {
          const data = await res.json();
          if (data?.bypassed) {
            window.location.replace("/");
          }
        }
      } catch {
        // Stay on /coming-soon if check fails
      }
    };

    void checkBypass();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
