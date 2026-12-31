"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";

// Target: January 1, 2027 at 12:00 AM IST (+05:30)
const LAUNCH_TARGET_ISO = "2027-01-01T00:00:00+05:30";
const LAUNCH_TARGET_MS = new Date(LAUNCH_TARGET_ISO).getTime();

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

function getTimeRemaining(nowMs: number): TimeRemaining {
  const diff = LAUNCH_TARGET_MS - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    isLive: false,
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

interface ComingSoonCountdownProps {
  align?: "center" | "responsive";
}

export default function ComingSoonCountdown({
  align = "center",
}: ComingSoonCountdownProps = {}) {
  const isResponsive = align === "responsive";
  const [remaining, setRemaining] = useState<TimeRemaining | null>(null);

  useEffect(() => {
    const update = () => setRemaining(getTimeRemaining(Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (remaining?.isLive) {
    return (
      <div
        className={`mt-8 sm:mt-9 flex flex-col gap-5 ${
          isResponsive ? "items-center lg:items-start" : "items-center"
        }`}
      >
        <p
          role="status"
          className="rounded-lg border border-primary-green/30 bg-primary-green/5 px-5 py-2.5 text-sm font-medium text-gray-900"
        >
          We are live. Welcome to 2027 on AKAM Digital.
        </p>
        <Link href="/">
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRight className="w-4 h-4" />}
            iconPosition="right"
            className="px-7 py-3"
          >
            Explore AKAM Digital
          </Button>
        </Link>
      </div>
    );
  }

  const units = [
    { key: "days", label: "Days", value: remaining ? pad(remaining.days) : "--", isSeconds: false },
    { key: "hours", label: "Hours", value: remaining ? pad(remaining.hours) : "--", isSeconds: false },
    { key: "minutes", label: "Minutes", value: remaining ? pad(remaining.minutes) : "--", isSeconds: false },
    { key: "seconds", label: "Seconds", value: remaining ? pad(remaining.seconds) : "--", isSeconds: true },
  ];

  const secondProgress = remaining ? (60 - remaining.seconds) / 60 : 0;

  return (
    <div
      className={`mt-8 sm:mt-9 w-full ${
        isResponsive ? "max-w-lg mx-auto lg:mx-0" : "max-w-xl mx-auto"
      }`}
    >
      <div
        role="timer"
        aria-live="off"
        aria-label="Countdown to launch on January 1, 2027 at 12:00 AM IST"
        className="grid grid-cols-4 gap-2 sm:gap-3.5"
      >
        {units.map((unit) => (
          <div
            key={unit.key}
            className={`relative overflow-hidden rounded-lg sm:rounded-xl border px-1.5 py-4 sm:px-4 sm:py-5 flex flex-col items-center justify-center ${
              unit.isSeconds
                ? "bg-white border-gray-200"
                : "bg-gray-50 border-gray-200"
            }`}
          >
            {unit.isSeconds && (
              <>
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-0.5 bg-gray-100"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-0.5 bg-primary-green origin-left"
                  style={{
                    transform: `scaleX(${secondProgress})`,
                    transition:
                      !remaining || remaining.seconds === 59
                        ? "none"
                        : "transform 950ms linear",
                  }}
                />
              </>
            )}
            <div className="overflow-hidden py-0.5">
              <span
                key={unit.value}
                className={`block text-2xl sm:text-5xl font-semibold tracking-tight tabular-nums leading-none ${
                  remaining ? "animate-countdown-tick" : ""
                } ${unit.isSeconds ? "text-primary-green" : "text-gray-950"}`}
                suppressHydrationWarning
              >
                {unit.value}
              </span>
            </div>
            <span className="mt-2 sm:mt-2.5 text-[9px] sm:text-[11px] font-medium uppercase tracking-[0.08em] sm:tracking-[0.14em] text-gray-500">
              {unit.label}
            </span>
          </div>
        ))}
      </div>

      <p
        className={`mt-3.5 text-xs sm:text-sm text-gray-500 ${
          isResponsive ? "text-center lg:text-left" : "text-center"
        }`}
      >
        Launching{" "}
        <span className="text-gray-900 font-medium">1 January 2027 · 12:00 AM IST</span>
      </p>
    </div>
  );
}
