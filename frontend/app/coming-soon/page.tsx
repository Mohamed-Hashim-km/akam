import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import akamLogo from "@/public/images/akamdigital.png";
import ComingSoonCountdown from "@/components/ComingSoonCountdown";

export const metadata: Metadata = {
  title: "Coming Soon — AKAM Digital",
  description:
    "AKAM Digital launches into the new year on January 1, 2027 at 12:00 AM IST. Curated Malayalam stories, poetry, visual arts, and monthly digital editions.",
  robots: {
    index: false,
    follow: true,
  },
};

const SOCIAL_LINKS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/akam_digital",
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@akamvideo2025",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/people/AKAM/61577932417864",
  },
];

export default function ComingSoonPage() {
  return (
    <div className="min-h-screen w-full bg-white text-dark-text font-poppins flex flex-col">
      {/* Signature AKAM 3-color hairline ribbon */}
      <div
        aria-hidden="true"
        className="w-full h-1 shrink-0"
        style={{
          background:
            "linear-gradient(90deg, #29ABE2 0%, #22B573 50%, #D9E021 100%)",
        }}
      />

      {/* Clean Top Brand Header */}
      <header className="w-full border-b border-gray-100">
        <div className="w-full px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between max-w-6xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-dark-bg rounded"
          >
            <Image
              src={akamLogo}
              alt="AKAM Digital"
              priority
              unoptimized
              className="h-10 sm:h-14 lg:h-16 w-auto object-contain"
            />
          </Link>

          <span className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-gray-500">
            01 Jan 2027
          </span>
        </div>
      </header>

      {/* Main Centered Launch Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-16 text-center max-w-3xl mx-auto w-full">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-green mb-4">
          Coming Soon
        </p>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold text-gray-950 tracking-tight leading-[1.1]">
          Something new
          <br />
          begins at midnight.
        </h1>

        <p className="mt-5 text-sm sm:text-base text-gray-600 max-w-lg leading-relaxed font-normal">
          Where Malayalam literature lives — curated stories, poetry, visual
          arts, cultural conversations, and the monthly AKAM Magazine.
        </p>

        {/* Live Countdown */}
        <ComingSoonCountdown />

        {/* Quiet Editorial Social Row */}
        <div className="mt-12 sm:mt-14 pt-6 border-t border-gray-200 w-full max-w-sm flex flex-col items-center gap-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-gray-500">
            Follow us
          </p>
          <div className="flex items-center justify-center gap-6 flex-wrap">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-medium text-gray-700 hover:text-gray-950 underline-offset-4 hover:underline transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-dark-bg rounded"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-gray-400" />
              </a>
            ))}
          </div>
        </div>
      </main>

      {/* Minimal Brand Footer */}
      <footer className="w-full px-4 py-6 text-center text-xs text-gray-500 border-t border-gray-100">
        © {new Date().getFullYear()} AKAM Digital · India&apos;s First Digital Literary Platform
      </footer>
    </div>
  );
}
