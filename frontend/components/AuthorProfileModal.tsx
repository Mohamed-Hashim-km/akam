"use client";

import React, { useEffect, useId } from "react";
import Image from "next/image";
import { X, Sparkles } from "lucide-react";
import { formatAssetUrl } from "@/lib/config";

export interface AuthorProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  name?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  badgeLabel?: string;
}

export const AuthorProfileModal: React.FC<AuthorProfileModalProps> = ({
  isOpen,
  onClose,
  name,
  bio,
  avatarUrl,
  badgeLabel = "AKAM Author Profile",
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const displayName = name?.trim() || "Unknown Author";
  const resolvedAvatarUrl = formatAssetUrl(avatarUrl);
  const bioText = bio?.trim() || "Author at Akam Journal";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in font-poppins"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-[32px] p-6 sm:p-8 shadow-2xl border border-gray-100 overflow-hidden text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close author profile"
          className="absolute top-5 right-5 text-gray-400 hover:text-black p-1.5 rounded-full hover:bg-gray-100 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Badge */}
        <div className="flex items-center gap-2 mb-4">
          <span className="bg-[#E4F953] text-[#040706] font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-xl shadow-2xs flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> {badgeLabel}
          </span>
        </div>

        {/* Profile Avatar */}
        <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-4 border-gray-50 mx-auto mb-4 bg-gray-100 flex items-center justify-center shrink-0">
          {resolvedAvatarUrl ? (
            <Image
              src={resolvedAvatarUrl}
              alt={displayName}
              fill
              className="object-cover object-center"
              unoptimized
            />
          ) : (
            <span className="text-4xl font-bold text-gray-700">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {/* Author Name */}
        <h3
          id={titleId}
          className="text-2xl sm:text-3xl font-bold text-gray-950 text-center tracking-tight mb-1 break-words"
        >
          {displayName}
        </h3>
        <p className="text-xs sm:text-sm font-semibold text-emerald-700 text-center mb-6">
          Verified Platform Author
        </p>

        {/* Full Biography */}
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 mb-2 text-gray-800 text-sm leading-relaxed max-h-[220px] overflow-y-auto font-normal">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
            Author Biography &amp; Details
          </span>
          <p className="text-gray-900 leading-relaxed font-normal whitespace-pre-line">
            {bioText}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthorProfileModal;
