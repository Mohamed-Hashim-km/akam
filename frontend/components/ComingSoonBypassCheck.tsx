"use client";

import { useEffect } from "react";
import { isComingSoonBypassEmail } from "@/lib/comingSoonBypass";

export default function ComingSoonBypassCheck() {
  useEffect(() => {
    let cancelled = false;

    const checkBypass = async () => {
      try {
        const token = localStorage.getItem("akam_token");
        const rawUser = localStorage.getItem("akam_user");
        if (!token || !rawUser) return;

        const user = JSON.parse(rawUser);
        if (!isComingSoonBypassEmail(user?.email)) return;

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
