"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import ReadingPlansSection from "@/components/ReadingPlansSection";
import AboutDigitalEdition from "@/components/AboutDigitalEdition";
import PayUModal from "@/components/PayUModal";
import AuthModal from "@/components/AuthModal";
import StudentVerificationModal, { StudentApplicationData } from "@/components/StudentVerificationModal";
import { useSubscription } from "@/lib/useSubscription";

export default function PlansPage() {
  const { subscriptionEnabled, priceInr } = useSubscription();
  const [payUModalOpen, setPayUModalOpen] = useState(false);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authAction, setAuthAction] = useState<"subscribe" | "student" | null>(null);
  const [user, setUser] = useState<any>(null);

  // User subscription states
  const [isPassActive, setIsPassActive] = useState(false);
  const [studentStatus, setStudentStatus] = useState<"NONE" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED">("NONE");

  const loadUserState = () => {
    if (typeof window !== "undefined") {
      const u = localStorage.getItem("akam_user");
      const token = localStorage.getItem("akam_token");
      if (u && token) {
        try {
          setUser(JSON.parse(u));
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }

      const activePass = localStorage.getItem("akam_masika_pass") === "true";
      setIsPassActive(activePass);

      const storedStudent = localStorage.getItem("akam_student_application");
      if (storedStudent) {
        try {
          const parsed = JSON.parse(storedStudent) as StudentApplicationData;
          setStudentStatus(parsed.status);
        } catch {
          // ignore corrupted data
        }
      }
    }
  };

  useEffect(() => {
    loadUserState();
    window.addEventListener("akam_user_updated", loadUserState);
    return () => window.removeEventListener("akam_user_updated", loadUserState);
  }, []);

  const handleStudentStatusChange = (newStatus: "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "NONE") => {
    setStudentStatus(newStatus);
  };

  const handleSubscribeRequest = () => {
    if (!user) {
      setAuthAction("subscribe");
      setAuthModalOpen(true);
    } else {
      setPayUModalOpen(true);
    }
  };

  const handleStudentApplyRequest = () => {
    if (!user) {
      setAuthAction("student");
      setAuthModalOpen(true);
    } else {
      setStudentModalOpen(true);
    }
  };

  return (
    <main className="min-h-screen bg-white font-poppins text-gray-900 pb-16">
    

      {/* ── Features Comparison Table Section ────────────────────────── */}
      {!subscriptionEnabled ? (
        <section className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-primary-green">
            Free Access Enabled
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold text-gray-950 tracking-tight">
            No subscription needed right now.
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Subscriptions are temporarily paused — every story, article, and
            Akam Masika e-magazine edition is open to read for free. Existing
            passes and their expiry dates remain saved.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/works"
              className="inline-flex items-center justify-center rounded-full bg-dark-bg px-6 py-2.5 text-sm font-medium text-white hover:bg-black/85 transition"
            >
              Read Stories
            </Link>
            <Link
              href="/emagazine"
              className="inline-flex items-center justify-center rounded-full border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50 transition"
            >
              Open Akam Masika
            </Link>
          </div>
        </section>
      ) : (
        <ReadingPlansSection
          onSubscribe={handleSubscribeRequest}
          onStudentApply={handleStudentApplyRequest}
          isLoggedIn={Boolean(user)}
        />
      )}

      {/* ── PayU Checkout Modal ───────────────────────────────────────── */}
      <PayUModal
        isOpen={payUModalOpen}
        onClose={() => setPayUModalOpen(false)}
        planName="6-Month Akam Digital Pass"
        billingCycle="sixmonth"
        priceAmount={priceInr}
        onSuccess={() => setIsPassActive(true)}
      />

      {/* ── Auth Modal (if user clicks subscribe or student pass while logged out) ───── */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthAction(null);
        }}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setAuthModalOpen(false);
          if (authAction === "student") {
            setStudentModalOpen(true);
          } else if (authAction === "subscribe") {
            setPayUModalOpen(true);
          }
          setAuthAction(null);
        }}
      />

      {/* ── Student ID Card Verification Modal ───────────────────────── */}
      <StudentVerificationModal
        isOpen={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        onStatusChange={handleStudentStatusChange}
      />
    </main>
  );
}

