"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  User,
  Clock,
  BookOpen,
  Share2,
  Check,
  Tag,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Heart,
  Bookmark,
  MessageSquare,
  MessageSquareOff,
  Flag,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Send,
  Play,
  Video,
  Palette,
  Lock,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import type { Swiper as SwiperClass } from "swiper";
import Button from "@/components/ui/Button";
import AuthModal from "@/components/AuthModal";
import AuthorProfileModal from "@/components/AuthorProfileModal";
import { API_BASE_URL, apiFetch, formatAssetUrl } from "@/lib/config";
import { useSubscription } from "@/lib/useSubscription";
import dynamic from "next/dynamic";

const FreemiumPaywall = dynamic(() => import("@/components/FreemiumPaywall"), { ssr: false });
const StudentVerificationModal = dynamic(() => import("@/components/StudentVerificationModal"), { ssr: false });

// Swiper CSS imports
import "swiper/css";
import "swiper/css/navigation";

interface DisputeInfo {
  id: string;
  reason: string;
  details?: string | null;
  editorialNote?: string | null;
  disputedAt: string;
  disputeExpiresAt?: string | null;
  authorResponse?: string | null;
  authorRespondedAt?: string | null;
}

interface StoryDetail {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  content?: string;
  category?: string;
  coverImageUrl: string | null;
  submissionType?: string;
  mediaUrl?: string | null;
  status: string;
  createdAt: string;
  updatedAt?: string;
  authorId: string;
  authorName?: string | null;
  authorEmail?: string;
  authorAvatarUrl?: string | null;
  authorBio?: string | null;
  hasFullAccess?: boolean;
  commentsEnabled?: boolean;
  totalLength?: number;
  previewLength?: number;
  disputeInfo?: DisputeInfo | null;
}

interface CommentItem {
  id: string;
  storyId: string;
  userId: string;
  userName: string | null;
  userAvatarUrl: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export default function WorkDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [story, setStory] = useState<StoryDetail | null>(null);
  const [relatedStories, setRelatedStories] = useState<StoryDetail[]>([]);
  const [carouselTitle] = useState<string>("More Works to Explore");
  const [swiperInstance, setSwiperInstance] = useState<SwiperClass | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // User & Auth
  const [user, setUser] = useState<any>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Engagement State
  const [likeCount, setLikeCount] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Comments State
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [togglingComments, setTogglingComments] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Report Modal State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportingCommentId, setReportingCommentId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("INAPPROPRIATE");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Author Dispute Response Modal State
  const [disputeResponseModalOpen, setDisputeResponseModalOpen] = useState(false);
  const [disputeResponseText, setDisputeResponseText] = useState("");
  const [submittingDisputeResponse, setSubmittingDisputeResponse] = useState(false);

  // Student Verification Modal — lifted to page level so it survives FreemiumPaywall unmount
  const [studentModalOpen, setStudentModalOpen] = useState(false);

  // Author Profile Modal State
  const [authorModalOpen, setAuthorModalOpen] = useState(false);

  // Reading Progress State
  const [readingProgress, setReadingProgress] = useState(0);
  const progressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const storyContentRef = useRef<HTMLDivElement | null>(null);

  // Active painting gallery slide
  const [activePaintingIndex, setActivePaintingIndex] = useState(0);

  // Load user data from localStorage
  // ── Freemium / Subscription ─────────────────────────────────────────────
  const { isSubscribed, refreshSubscription } = useSubscription();

  const loadUser = () => {
    const savedUser = localStorage.getItem("akam_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error(e);
      }
    } else {
      setUser(null);
    }
  };

  const fetchStoryData = useCallback(async (showLoading = false) => {
    if (!id) return;
    if (showLoading) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${id}`);
      if (res.ok) {
        const data: StoryDetail = await res.json();
        setStory(data);

        // Fetch engagement status
        fetchEngagement(data.id);
        // Fetch comments
        fetchComments(data.id);

        // Fetch catalog for related stories
        const catalogRes = await apiFetch(`${API_BASE_URL}/stories?status=APPROVED&limit=10`);
        if (catalogRes.ok) {
          const json = await catalogRes.json();
          const items: StoryDetail[] = json.data || (Array.isArray(json) ? json : []);
          setRelatedStories(items.filter((s) => s.id !== data.id));
        }
      } else {
        setError("Work not found");
      }
    } catch (err) {
      console.error("Failed to load work details", err);
      setError("Error loading work");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchStoryData(true);
  }, [fetchStoryData]);

  // When subscription status turns active, reload story to fetch full body text silently
  useEffect(() => {
    if (isSubscribed && story && story.hasFullAccess === false) {
      fetchStoryData(false);
    }
  }, [isSubscribed, story?.hasFullAccess, fetchStoryData]);

  // Dynamic SEO title
  useEffect(() => {
    if (story?.title) {
      const authorText = story.authorName ? ` — ${story.authorName}` : "";
      document.title = `${story.title}${authorText} | AKAM Digital`;
    }
  }, [story]);

  useEffect(() => {
    const handleUserUpdated = () => {
      loadUser();
      fetchStoryData(false);
    };
    loadUser();
    window.addEventListener("akam_user_updated", handleUserUpdated);
    return () => {
      window.removeEventListener("akam_user_updated", handleUserUpdated);
    };
  }, [fetchStoryData]);

  const fetchEngagement = async (storyId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyId}/engagement`);
      if (res.ok) {
        const data = await res.json();
        setLikeCount(data.likeCount || 0);
        setCommentCount(data.commentCount || 0);
        setIsLiked(!!data.isLiked);
        setIsBookmarked(!!data.isBookmarked);
      }
    } catch (e) {
      console.error("Failed to fetch engagement stats", e);
    }
  };

  const fetchComments = async (storyId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyId}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (e) {
      console.error("Failed to fetch comments", e);
    }
  };

  // Section-based scroll tracker for story narrative reading progress
  useEffect(() => {
    if (!story) return;

    const userRoleUpper = (user?.role || "").toUpperCase();
    const isStaff = ["ADMIN", "EDITOR", "EDITORIAL", "CHIEF_EDITOR", "STAFF_EDITOR"].includes(userRoleUpper);
    const isAuthor = Boolean(user && (user.id === story.authorId || user.email === story.authorEmail));
    const canReadFull = isStaff || isAuthor || isSubscribed || story.hasFullAccess;

    // Calculate maximum preview percentage allowed for this story
    const previewRatio = story.totalLength && story.totalLength > 0
      ? Math.min(0.20, Math.max(0.05, (story.content?.length || 0) / story.totalLength))
      : 0.15;
    const maxPreviewPercent = Math.round(previewRatio * 100);

    const handleScroll = () => {
      const currentScroll = window.scrollY;
      let percent = 0;

      if (storyContentRef.current) {
        const rect = storyContentRef.current.getBoundingClientRect();
        const elementTop = rect.top + currentScroll;
        const elementHeight = storyContentRef.current.offsetHeight;
        const windowHeight = window.innerHeight;

        // Calculate progress through the story content block only
        const scrolled = (currentScroll + windowHeight) - elementTop;
        if (elementHeight > 0) {
          const rawScrollRatio = Math.min(1, Math.max(0, scrolled / elementHeight));
          if (canReadFull) {
            percent = Math.min(100, Math.round(rawScrollRatio * 100));
          } else {
            // Scale progress proportionally to the preview length relative to full work
            percent = Math.min(maxPreviewPercent, Math.round(rawScrollRatio * maxPreviewPercent));
          }
        }
      } else {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (totalHeight > 0) {
          const rawRatio = Math.min(1, Math.max(0, currentScroll / totalHeight));
          if (canReadFull) {
            percent = Math.min(100, Math.round(rawRatio * 100));
          } else {
            percent = Math.min(maxPreviewPercent, Math.round(rawRatio * maxPreviewPercent));
          }
        }
      }

      setReadingProgress(percent);

      // Debounce API update if user is logged in
      const isLoggedIn = user || (typeof window !== "undefined" && localStorage.getItem("akam_user"));
      if (isLoggedIn && percent > 2) {
        if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
        progressTimerRef.current = setTimeout(async () => {
          try {
            await apiFetch(`${API_BASE_URL}/stories/${story.id}/progress`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                progressPercent: percent,
                lastScrollPosition: Math.round(currentScroll),
                isCompleted: canReadFull ? percent >= 90 : false,
              }),
            });
          } catch (e) {
            console.error("Failed to record reading progress", e);
          }
        }, 1000);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
    };
  }, [story, user, isSubscribed]);

  // Handlers for engagement actions
  const handleLikeToggle = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!story) return;

    // Optimistic update
    setIsLiked(!isLiked);
    setLikeCount((prev) => (isLiked ? Math.max(0, prev - 1) : prev + 1));

    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${story.id}/like`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setIsLiked(data.liked);
        setLikeCount(data.likeCount);
      } else {
        fetchEngagement(story.id);
      }
    } catch (e) {
      console.error(e);
      fetchEngagement(story.id);
    }
  };

  const handleBookmarkToggle = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!story) return;

    setIsBookmarked(!isBookmarked);

    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${story.id}/bookmark`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setIsBookmarked(data.bookmarked);
      } else {
        fetchEngagement(story.id);
      }
    } catch (e) {
      console.error(e);
      fetchEngagement(story.id);
    }
  };

  const handleToggleComments = async () => {
    if (!story || togglingComments) return;
    setTogglingComments(true);
    setCommentError(null);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${story.id}/toggle-comments`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data?.message || "Failed to update comment settings.");
        return;
      }
      setStory((prev) => (prev ? { ...prev, commentsEnabled: data.commentsEnabled } : prev));
    } catch (err) {
      console.error("Failed to toggle comments", err);
      setCommentError("Failed to update comment settings.");
    } finally {
      setTogglingComments(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!story) return;
    if (story.commentsEnabled === false) {
      setCommentError("Comments are turned off for this work.");
      return;
    }

    setSubmittingComment(true);
    setCommentError(null);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${story.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (res.ok) {
        const addedComment = await res.json();
        setComments((prev) => [addedComment, ...prev]);
        setCommentCount((prev) => prev + 1);
        setNewComment("");
      } else {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 403) {
          setStory((prev) => (prev ? { ...prev, commentsEnabled: false } : prev));
        }
        setCommentError(errData?.message || "Failed to post comment.");
      }
    } catch (err) {
      console.error("Failed to post comment", err);
      setCommentError("Failed to post comment.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;

    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/comments/${commentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        setCommentCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error("Failed to delete comment", err);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setSubmittingReport(true);
    try {
      const endpoint = reportingCommentId
        ? `${API_BASE_URL}/stories/comments/${reportingCommentId}/report`
        : `${API_BASE_URL}/stories/${story?.id}/report`;

      const res = await apiFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim() || undefined,
        }),
      });

      if (res.ok) {
        setReportSuccess(true);
        setTimeout(() => {
          setReportSuccess(false);
          setReportModalOpen(false);
          setReportDetails("");
          setReportingCommentId(null);
        }, 2000);
      }
    } catch (err) {
      console.error("Failed to submit report", err);
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleSubmitDisputeClarification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!story || !disputeResponseText.trim()) return;
    setSubmittingDisputeResponse(true);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${story.id}/dispute-response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: disputeResponseText.trim() }),
      });
      if (res.ok) {
        alert("Your clarification response has been submitted to the Editorial Board.");
        setDisputeResponseModalOpen(false);
        fetchStoryData(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Failed to submit dispute response");
      }
    } catch (e) {
      console.error("Failed to submit dispute response", e);
      alert("Error submitting dispute response");
    } finally {
      setSubmittingDisputeResponse(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  // ─── Markdown / HTML helpers (matching submit/page.tsx Live Reader View) ───
  const convertMarkdownToHtml = (mdStr: string): string => {
    if (!mdStr) return "";
    let html = mdStr.replace(/\r\n/g, "\n");
    html = html.replace(/&nbsp;/gi, " ").replace(/&#160;/gi, " ");
    html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<div contenteditable="false" class="my-6 text-center select-none"><img src="$2" alt="$1" class="max-h-[420px] max-w-full w-auto mx-auto rounded-2xl border border-gray-200 shadow-md object-contain inline-block" /></div><p><br></p>');
    html = html.replace(/^###\s+(.*)$/gm, '<h3 class="text-xl font-bold my-3 text-gray-900">$1</h3>');
    html = html.replace(/^##\s+(.*)$/gm, '<h2 class="text-2xl font-bold my-4 text-gray-950">$1</h2>');
    html = html.replace(/\*\*(.*?)\*\*/g, "<b>$1</b>").replace(/__(.*?)__/g, "<b>$1</b>");
    html = html.replace(/\*(.*?)\*/g, "<i>$1</i>");
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-emerald-700 underline font-medium hover:text-emerald-900">$1</a>');
    html = html.replace(/^>\s+(.*)$/gm, '<blockquote class="border-l-4 border-emerald-500 pl-4 py-2 italic my-4 text-gray-800 bg-gray-50/70 rounded-r-xl">$1</blockquote>');
    html = html.replace(/^[\*\-]\s+(.*)$/gm, '<ul class="my-2"><li class="ml-4 list-disc mb-1 text-gray-900">$1</li></ul>');
    html = html.replace(/^\d+\.\s+(.*)$/gm, '<ol class="my-2"><li class="ml-4 list-decimal mb-1 text-gray-900">$1</li></ol>');
    html = html.replace(/\*\*/g, "");
    const lines = html.split("\n");
    const resultBlocks: string[] = [];
    let currentParagraphLines: string[] = [];
    const flushParagraph = () => {
      if (currentParagraphLines.length > 0) {
        const text = currentParagraphLines.join("<br>");
        if (text.trim()) resultBlocks.push(`<p class="mb-6 leading-[1.9] text-gray-900 whitespace-pre-wrap">${text}</p>`);
        currentParagraphLines = [];
      }
    };
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) { flushParagraph(); continue; }
      if (trimmed.startsWith('<div contenteditable="false"') || trimmed.startsWith("<h2") || trimmed.startsWith("<h3") || trimmed.startsWith("<blockquote") || trimmed.startsWith("<ul") || trimmed.startsWith("<ol") || trimmed.startsWith("<p")) {
        flushParagraph(); resultBlocks.push(trimmed); continue;
      }
      currentParagraphLines.push(trimmed);
    }
    flushParagraph();
    return resultBlocks.join("");
  };

  const renderStoryBody = (contentStr?: string) => {
    if (!contentStr || !contentStr.trim()) {
      return null;
    }

    // Split at image boundaries
    const withImgs = contentStr.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" />');
    const imgRegex = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
    const parts: Array<{ type: "text"; value: string } | { type: "image"; src: string; alt: string }> = [];
    let lastIndex = 0;
    let match;

    while ((match = imgRegex.exec(withImgs)) !== null) {
      if (match.index > lastIndex) {
        const chunk = withImgs.substring(lastIndex, match.index);
        if (chunk.trim()) parts.push({ type: "text", value: chunk });
      }
      const src = match[1];
      if (src) parts.push({ type: "image", src, alt: "Work Inline Image" });
      lastIndex = imgRegex.lastIndex;
    }
    if (lastIndex < withImgs.length) {
      const chunk = withImgs.substring(lastIndex);
      if (chunk.trim()) parts.push({ type: "text", value: chunk });
    }
    if (parts.length === 0) parts.push({ type: "text", value: contentStr });

    // Render with identical typography prose tokens as submit/page.tsx:L821
    return (
      <div className="space-y-4 pt-2 text-gray-900 font-normal text-base sm:text-lg">
        {parts.map((part, index) => {
          if (part.type === "image") {
            return (
              <div key={index} className="my-6 sm:my-8 flex justify-center">
                <img
                  src={formatAssetUrl(part.src)}
                  alt={part.alt}
                  className="w-auto max-w-full h-auto max-h-[500px] object-contain rounded-2xl shadow-xs"
                />
              </div>
            );
          }
          const renderedChunkHtml = convertMarkdownToHtml(part.value);
          return (
            <div
              key={index}
              className="prose prose-lg max-w-none text-gray-900 leading-[1.9] font-normal [&_p]:mb-6 [&_p]:mt-0 [&_p]:leading-[1.9] [&_p]:text-[#1A1A1A] [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_a]:text-emerald-700 [&_a]:underline [&_a]:font-medium [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-gray-950 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-gray-900 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-4 [&_blockquote]:py-2 [&_blockquote]:italic [&_blockquote]:my-4 [&_blockquote]:bg-gray-50/70 [&_blockquote]:rounded-r-xl"
              dangerouslySetInnerHTML={{ __html: renderedChunkHtml }}
            />
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center font-poppins">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black mb-4"></div>
          <p className="text-gray-900 text-sm font-semibold tracking-wider">Loading Work...</p>
        </div>
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] font-poppins flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-4">
          <BookOpen className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Work Not Found</h1>
        <p className="text-sm text-gray-500 max-w-md mb-8">
          The requested work may have been removed or is unavailable.
        </p>
        <Link href="/works">
          <Button variant="primary" size="md" icon={<ArrowLeft className="w-4 h-4 ml-1" />} iconPosition="left">
            Back to All Works
          </Button>
        </Link>
      </div>
    );
  }

  const userRoleUpper = (user?.role || "").toUpperCase();
  const isStaff = ["ADMIN", "EDITOR", "EDITORIAL", "CHIEF_EDITOR", "STAFF_EDITOR", "MODERATOR"].includes(userRoleUpper);
  const isAuthor = Boolean(user && (user.id === story.authorId || user.email === story.authorEmail));
  const canReadFull = isStaff || isAuthor || isSubscribed || story.hasFullAccess;

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-poppins relative">
      {/* Schema.org Article JSON-LD for Search Engines & LLMs */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: story.title,
            description: story.description || (story.content ? story.content.slice(0, 160) : story.title),
            image: story.coverImageUrl ? [formatAssetUrl(story.coverImageUrl)] : undefined,
            datePublished: story.createdAt || undefined,
            dateModified: story.updatedAt || story.createdAt || undefined,
            inLanguage: "ml",
            author: {
              "@type": "Person",
              name: story.authorName || "Akam Author",
            },
            publisher: {
              "@type": "Organization",
              name: "AKAM Digital",
              url: "https://akamdigital.in",
              logo: {
                "@type": "ImageObject",
                url: "https://akamdigital.in/icon.png",
              },
            },
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `https://akamdigital.in/works/${story.slug || story.id}`,
            },
          }),
        }}
      />

      {/* Top Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-gray-100 z-50">
        <div
          className="h-full bg-emerald-500 transition-all duration-150"
          style={{ width: `${readingProgress}%` }}
        />
      </div>

      {/* Top Header Navigation */}
      <div className="bg-white border-b border-gray-200 py-4 sticky top-1 z-30 shadow-xs">
        <div className="container px-4 mx-auto flex items-center justify-between">
          <Link href="/works">
            <Button
              variant="secondary"
              size="sm"
              icon={<ArrowLeft className="w-4 h-4" />}
              iconPosition="left"
              className="border border-gray-300 shadow-xs cursor-pointer"
            >
              All Works
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            {/* Report Button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={<Flag className="w-4 h-4 text-gray-500 hover:text-red-500 transition-colors" />}
              onClick={() => {
                setReportingCommentId(null);
                setReportModalOpen(true);
              }}
              className="text-gray-500 hover:text-red-500 cursor-pointer text-xs"
            >
              <span className="hidden sm:inline">Report</span>
            </Button>

            {/* Share Button */}
            <Button
              variant="secondary"
              size="sm"
              icon={copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              iconPosition="left"
              onClick={handleShare}
              className="border border-gray-300 shadow-xs cursor-pointer text-xs"
            >
              {copied ? "Link Copied!" : "Share"}
            </Button>
          </div>
        </div>
      </div>

      {/* Story Main Reader Content */}
      <main className="container max-w-5xl lg:max-w-6xl px-4 sm:px-6 lg:px-8 mx-auto py-10 sm:py-16">
        {/* ── Active Dispute Investigation Notice (Visible only to Author and Editorial Board) ── */}
        {story.status === "DISPUTED" && (() => {
          const daysLeft = story.disputeInfo?.disputeExpiresAt
            ? Math.max(0, Math.ceil((new Date(story.disputeInfo.disputeExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
            : story.disputeInfo?.disputedAt
            ? Math.max(0, 30 - Math.ceil((Date.now() - new Date(story.disputeInfo.disputedAt).getTime()) / (1000 * 60 * 60 * 24)))
            : 30;

          return (
            <div className="mb-10 bg-gradient-to-r from-amber-50/95 via-amber-50/50 to-white border border-amber-300/90 rounded-[24px] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-gray-900">Work Under Dispute Investigation</h3>
                      <span className="bg-amber-100 text-amber-800 font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border border-amber-200">
                        Hidden from Public Catalog
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-2xl">
                      This work has been reported and placed under editorial dispute. It is currently hidden from public readers until the dispute is resolved.
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex flex-col sm:items-end gap-2">
                  <div className={`px-3.5 py-1.5 rounded-xl border ${
                    daysLeft <= 5 ? "bg-rose-50 border-rose-200 text-rose-900" : "bg-amber-100/80 border-amber-300 text-amber-950"
                  }`}>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-amber-800 flex items-center sm:justify-end gap-1">
                      <Clock className="w-3 h-3 text-amber-700" /> Deadline to React
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-amber-950">
                      {daysLeft} Day{daysLeft === 1 ? "" : "s"} Remaining
                    </p>
                  </div>
                </div>
              </div>

              {/* Note / Details Section */}
              <div className="mt-4 pt-3 border-t border-amber-200/70 space-y-2 text-xs text-amber-950">
                {story.disputeInfo?.reason && (
                  <p><strong className="font-semibold text-amber-950">Dispute Reason:</strong> {story.disputeInfo.reason.replace(/_/g, " ")}</p>
                )}
                {story.disputeInfo?.editorialNote && (
                  <div className="bg-white/80 border border-amber-200 rounded-xl p-3">
                    <strong className="font-semibold text-amber-950 block mb-1">Editorial Note:</strong>
                    <p className="italic text-gray-800">{story.disputeInfo.editorialNote}</p>
                  </div>
                )}
                {story.disputeInfo?.authorResponse ? (
                  <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <strong className="font-semibold text-emerald-950 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Author Clarification (Under Editorial Review)
                      </strong>
                      {story.disputeInfo.authorRespondedAt && (
                        <span className="text-[10px] text-emerald-700">
                          Submitted on {new Date(story.disputeInfo.authorRespondedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-800 bg-white/70 p-2.5 rounded-lg border border-emerald-100 text-xs leading-relaxed">
                      {story.disputeInfo.authorResponse}
                    </p>
                  </div>
                ) : isAuthor ? (
                  <p className="text-amber-800 text-xs">
                    Please submit your response or proof of authorship within the 30-day window. If no response is provided, this work will be automatically unpublished.
                  </p>
                ) : null}
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-amber-200/70 flex items-center justify-between flex-wrap gap-3">
                {isStaff && (
                  <Link
                    href="/editorial?tab=reports"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 hover:text-black underline"
                  >
                    Open in Editorial Reports Queue →
                  </Link>
                )}
                {isAuthor && (
                  <div className="flex items-center gap-2 ml-auto">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Send className="w-3.5 h-3.5" />}
                      iconPosition="left"
                      className="h-9 px-5 text-xs font-semibold rounded-full shadow-xs cursor-pointer"
                      onClick={() => {
                        setDisputeResponseText(story.disputeInfo?.authorResponse || "");
                        setDisputeResponseModalOpen(true);
                      }}
                    >
                      {story.disputeInfo?.authorResponse ? "Update Clarification" : "Submit Clarification Response"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        <article>
          {/* Header Metadata Section */}
          <header className="mb-10 text-center max-w-3xl mx-auto">
            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="bg-[#E4F953] text-[#040706] font-bold text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-xl shadow-xs inline-block">
                {(story.submissionType === "PAINTING" ? "Visual Arts" : story.submissionType === "VIDEO" ? "Video" : (story.category || "Article")).toUpperCase()}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-950 tracking-tight text-balance leading-[1.2] mb-4">
              {story.title}
            </h1>

            {/* Description / Subtitle */}
            {story.description && (
              <p className="text-base sm:text-lg text-gray-500 font-normal leading-relaxed max-w-2xl mx-auto mb-6">
                {story.description}
              </p>
            )}

            {/* Author Byline & Metadata Card */}
            <div className="flex items-center justify-center pt-2">
              <button
                type="button"
                onClick={() => setAuthorModalOpen(true)}
                aria-haspopup="dialog"
                title="View author profile"
                className="flex items-center gap-3 rounded-2xl px-3 py-1.5 -mx-3 hover:bg-gray-100/80 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
              >
                <div className="w-11 h-11 rounded-full bg-gray-200 overflow-hidden relative shadow-xs shrink-0 ring-2 ring-transparent group-hover:ring-gray-300 transition-all">
                  {story.authorAvatarUrl ? (
                    <Image
                      src={formatAssetUrl(story.authorAvatarUrl)}
                      alt={story.authorName || "Author"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-700 font-bold text-sm">
                      {(story.authorName || story.authorEmail || "A").charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-gray-900 leading-tight group-hover:underline decoration-gray-400 underline-offset-2">
                    {story.authorName || story.authorEmail || "Unknown Author"}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                    <span>{new Date(story.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span>~{Math.max(1, Math.ceil((story.content?.split(/\s+/).length || 0) / 200))} min read</span>
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </header>

          {/* Featured Video Embed or Cover Image */}
          {(story.submissionType?.toUpperCase() === "VIDEO" || story.category?.toLowerCase() === "video") && story.mediaUrl ? (
            !canReadFull ? (
              <div className="w-full max-w-4xl lg:max-w-5xl mx-auto aspect-video rounded-[32px] overflow-hidden mb-12 bg-black shadow-xl relative flex items-center justify-center group border border-gray-800">
                {/* Background Video Thumbnail */}
                {(() => {
                  const clean = story.mediaUrl?.trim() || "";
                  let thumb = story.coverImageUrl;
                  if (!thumb) {
                    const ytMatch = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/);
                    if (ytMatch && ytMatch[1]) {
                      thumb = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
                    }
                  }
                  if (thumb) {
                    return (
                      <Image
                        src={formatAssetUrl(thumb)}
                        alt={story.title}
                        fill
                        unoptimized
                        className="object-cover filter blur-[3px] brightness-[0.45] scale-105 transition-transform duration-700 pointer-events-none select-none"
                      />
                    );
                  }
                  return <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-gray-900 to-black" />;
                })()}

                {/* Lock Overlay */}
                <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/80 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl mb-4 group-hover:scale-105 transition-transform">
                    <Lock className="w-8 h-8 sm:w-10 sm:h-10 text-[#E4F953]" />
                  </div>
                  <span className="bg-[#E4F953] text-[#040706] font-extrabold text-[10px] uppercase tracking-wider px-3.5 py-1 rounded-full shadow-xs mb-2.5">
                    Premium Video
                  </span>
                  <h3 className="text-white font-extrabold text-xl sm:text-2xl max-w-lg mb-1.5 drop-shadow-sm">
                    Subscriber Exclusive Video
                  </h3>
                  <p className="text-gray-300 text-xs sm:text-sm max-w-md drop-shadow-xs">
                    Subscribe to Akam Digital or apply for a free Student Pass to watch the full video.
                  </p>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-4xl lg:max-w-5xl mx-auto aspect-video rounded-[32px] overflow-hidden mb-12 bg-black shadow-lg flex items-center justify-center">
                {(() => {
                  const clean = story.mediaUrl.trim();

                  // 1. YouTube
                  const ytMatch = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/);
                  if (ytMatch && ytMatch[1]) {
                    return (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${ytMatch[1]}`}
                        title={story.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    );
                  }

                  // 2. Vimeo
                  const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
                  if (vimeoMatch && vimeoMatch[1]) {
                    return (
                      <iframe
                        src={`https://player.vimeo.com/video/${vimeoMatch[1]}`}
                        title={story.title}
                        allow="autoplay; fullscreen; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    );
                  }

                  // 3. Dailymotion
                  const dmMatch = clean.match(/(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/)([a-zA-Z0-9]+)/);
                  if (dmMatch && dmMatch[1]) {
                    return (
                      <iframe
                        src={`https://www.dailymotion.com/embed/video/${dmMatch[1]}`}
                        title={story.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    );
                  }

                  // 4. Google Drive
                  const gdMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
                  if (gdMatch && gdMatch[1]) {
                    return (
                      <iframe
                        src={`https://drive.google.com/file/d/${gdMatch[1]}/preview`}
                        title={story.title}
                        allow="autoplay; fullscreen"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    );
                  }

                  // 5. Direct video stream or file (MP4, WebM, OGG, MOV)
                  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(clean) || clean.startsWith("blob:") || /^https?:\/\/.*\/uploads\/.*video/i.test(clean)) {
                    return (
                      <video
                        src={formatAssetUrl(clean)}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    );
                  }

                  return (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white gap-3">
                      <Play className="w-12 h-12 text-[#E4F953]" />
                      <a
                        href={story.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-sm font-semibold hover:text-[#E4F953]"
                      >
                        Watch Video on External Source
                      </a>
                    </div>
                  );
                })()}
              </div>
            )
          ) : story.submissionType === "PAINTING" ? (
            (() => {
              const galleryImages: Array<{ src: string; alt: string }> = [];
              const seen = new Set<string>();

              if (story.content) {
                const imgRegex = /!\[(.*?)\]\((.*?)\)/g;
                let match;
                while ((match = imgRegex.exec(story.content)) !== null) {
                  const url = match[2]?.trim();
                  if (url && !seen.has(url)) {
                    seen.add(url);
                    galleryImages.push({ src: url, alt: match[1] || story.title });
                  }
                }
              }

              if (story.mediaUrl && !seen.has(story.mediaUrl.trim())) {
                seen.add(story.mediaUrl.trim());
                galleryImages.unshift({ src: story.mediaUrl.trim(), alt: story.title });
              }

              if (galleryImages.length === 0 && story.coverImageUrl && !seen.has(story.coverImageUrl.trim())) {
                galleryImages.push({ src: story.coverImageUrl.trim(), alt: story.title });
              }

              if (galleryImages.length === 0) return null;

              if (!canReadFull) {
                const previewImg = galleryImages[0];
                return (
                  <div className="w-full max-w-4xl lg:max-w-5xl mx-auto mb-10 space-y-4">
                    <div className="relative rounded-[32px] overflow-hidden bg-black/95 border border-gray-200 shadow-xl flex items-center justify-center min-h-[380px] sm:min-h-[500px] max-h-[80vh] group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formatAssetUrl(previewImg.src)}
                        alt={previewImg.alt || story.title}
                        className="w-full h-auto max-h-[80vh] object-contain mx-auto filter blur-[3px] brightness-60 scale-105 transition-all duration-700 select-none pointer-events-none"
                      />

                      {/* Counter Badge */}
                      {galleryImages.length > 1 && (
                        <div className="absolute top-4 left-4 z-10 bg-black/70 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                          <Palette className="w-3.5 h-3.5 text-purple-400" />
                          <span>{galleryImages.length} Artwork Pieces (Locked)</span>
                        </div>
                      )}

                      {/* Center Lock Overlay */}
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-10">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/80 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl mb-4 group-hover:scale-105 transition-transform">
                          <Lock className="w-8 h-8 sm:w-10 sm:h-10 text-[#E4F953]" />
                        </div>
                        <span className="bg-[#E4F953] text-[#040706] font-extrabold text-[10px] uppercase tracking-wider px-3.5 py-1 rounded-full shadow-xs mb-2.5">
                          Exclusive Visual Art
                        </span>
                        <h3 className="text-white font-extrabold text-xl sm:text-2xl max-w-lg mb-1.5 drop-shadow-sm">
                          Full Artwork & Gallery Locked
                        </h3>
                        <p className="text-gray-300 text-xs sm:text-sm max-w-md drop-shadow-xs">
                          Subscribe to Akam Digital to view full high-resolution artwork and access complete visual art exhibitions.
                        </p>
                      </div>
                    </div>

                    {/* Locked Thumbnails Strip if multiple images */}
                    {galleryImages.length > 1 && (
                      <div className="flex items-center gap-3 overflow-x-auto pb-2 px-1 opacity-60 pointer-events-none select-none">
                        {galleryImages.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative flex-shrink-0 w-20 sm:w-24 aspect-[4/3] rounded-xl overflow-hidden border border-gray-700 bg-gray-900 shadow-xs"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={formatAssetUrl(img.src)}
                              alt={img.alt || `Thumbnail ${idx + 1}`}
                              className="w-full h-full object-contain filter blur-[2px] brightness-50"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                              <Lock className="w-3.5 h-3.5 text-white/90" />
                            </div>
                            <span className="absolute bottom-1 right-1 text-[9px] font-bold bg-black/80 text-white px-1 rounded">
                              #{idx + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              const currentIdx = Math.min(Math.max(0, activePaintingIndex), galleryImages.length - 1);
              const currentImg = galleryImages[currentIdx];

              if (galleryImages.length === 1) {
                return (
                  <div className="relative w-full max-w-4xl lg:max-w-5xl mx-auto rounded-[32px] overflow-hidden mb-12 bg-gray-100 border border-gray-200 shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formatAssetUrl(currentImg.src)}
                      alt={currentImg.alt || story.title}
                      className="w-full h-auto max-h-[80vh] object-contain mx-auto"
                    />
                  </div>
                );
              }

              return (
                <div className="w-full max-w-4xl lg:max-w-5xl mx-auto mb-12 space-y-4">
                  {/* Main Gallery Display */}
                  <div className="relative rounded-[32px] overflow-hidden bg-black/95 border border-gray-200 shadow-xl flex items-center justify-center min-h-[380px] sm:min-h-[500px] max-h-[80vh] group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formatAssetUrl(currentImg.src)}
                      alt={currentImg.alt || `${story.title} - Image ${currentIdx + 1}`}
                      className="w-full h-auto max-h-[80vh] object-contain transition-all duration-300"
                    />

                    {/* Counter Badge */}
                    <div className="absolute top-4 left-4 z-10 bg-black/70 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                      <Palette className="w-3.5 h-3.5 text-purple-400" />
                      <span>Image {currentIdx + 1} of {galleryImages.length}</span>
                    </div>

                    {/* Prev / Next Buttons */}
                    <button
                      type="button"
                      onClick={() => setActivePaintingIndex((prev) => (prev > 0 ? prev - 1 : galleryImages.length - 1))}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-80 group-hover:opacity-100 shadow-lg cursor-pointer hover:scale-105"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePaintingIndex((prev) => (prev < galleryImages.length - 1 ? prev + 1 : 0))}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-80 group-hover:opacity-100 shadow-lg cursor-pointer hover:scale-105"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>

                    {/* Caption */}
                    {currentImg.alt && currentImg.alt !== story.title && (
                      <div className="absolute bottom-4 left-4 right-4 z-10 text-center">
                        <span className="inline-block bg-black/70 backdrop-blur-md text-white/90 text-xs px-3.5 py-1.5 rounded-xl max-w-md truncate">
                          {currentImg.alt}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Thumbnails Strip */}
                  <div className="flex items-center gap-3 overflow-x-auto pb-2 px-1">
                    {galleryImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePaintingIndex(idx)}
                        className={`relative flex-shrink-0 w-20 sm:w-24 aspect-[4/3] rounded-xl overflow-hidden bg-gray-900 border-2 transition-all cursor-pointer ${
                          idx === currentIdx
                            ? "border-purple-600 ring-2 ring-purple-300 scale-102 shadow-md"
                            : "border-transparent opacity-60 hover:opacity-100 hover:border-gray-300"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={formatAssetUrl(img.src)}
                          alt={img.alt || `Thumbnail ${idx + 1}`}
                          className="w-full h-full object-contain"
                        />
                        <span className="absolute bottom-1 right-1 text-[9px] font-bold bg-black/70 text-white px-1 rounded">
                          #{idx + 1}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()
          ) : null}

          {/* Narrative Body Text & Paywall */}
          <div ref={storyContentRef} className="max-w-3xl mx-auto relative">
            {(() => {
              // If painting submission and content is only images, don't re-render duplicate images in text
              let contentToRender = story.content;
              if (story.submissionType === "PAINTING" && story.content) {
                const textWithoutImages = story.content.replace(/!\[(.*?)\]\((.*?)\)/g, "").trim();
                contentToRender = textWithoutImages || undefined;
              }

              if (!canReadFull) {
                return (
                  <div className="relative space-y-6">
                    {/* Render preview of story content with fade bottom if there is text content */}
                    {contentToRender && (
                      <div className="relative overflow-hidden" style={{ maxHeight: "380px" }}>
                        {renderStoryBody(contentToRender)}
                        {/* Gradient fade to background at the bottom */}
                        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#F9FAFB] to-transparent pointer-events-none" />
                      </div>
                    )}
                    {/* FreemiumPaywall anchored directly below */}
                    <FreemiumPaywall
                      visible={true}
                      isLoggedIn={!!user}
                      onSubscribed={async () => {
                        await refreshSubscription();
                        await fetchStoryData(false);
                      }}
                      onStudentApply={() => setStudentModalOpen(true)}
                    />
                  </div>
                );
              }

              if (!contentToRender && story.submissionType === "PAINTING") {
                return null;
              }

              return renderStoryBody(contentToRender);
            })()}
          </div>

          {/* Social Engagement Floating Pill Bar */}
          <div className="max-w-3xl mx-auto mt-12 pt-8 border-t border-gray-200">
            <div className="flex items-center justify-between bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-3">
                {/* Like Button */}
                <button
                  type="button"
                  onClick={handleLikeToggle}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    isLiked
                      ? "bg-rose-50 text-rose-600 border border-rose-200"
                      : "bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? "fill-rose-500 text-rose-500" : "text-gray-500"}`} />
                  <span>{likeCount}</span>
                </button>

                {/* Bookmark Button */}
                <button
                  type="button"
                  onClick={handleBookmarkToggle}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    isBookmarked
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                      : "bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-emerald-500 text-emerald-500" : "text-gray-500"}`} />
                  <span className="hidden sm:inline">{isBookmarked ? "Saved" : "Save"}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="#comments-section"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-gray-500" />
                  <span>{commentCount}</span>
                </a>

                <button
                  type="button"
                  onClick={handleShare}
                  className="p-2.5 rounded-xl bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 cursor-pointer"
                  aria-label="Share"
                >
                  <Share2 className="w-4 h-4 text-gray-500" />
                </button>
              </div>
            </div>
          </div>

          {/* Author Card Footer */}
          {story.authorBio && (
            <button
              type="button"
              onClick={() => setAuthorModalOpen(true)}
              aria-haspopup="dialog"
              className="w-full max-w-3xl mx-auto mt-10 bg-white border border-gray-200 hover:border-gray-300 hover:shadow-sm rounded-3xl p-6 sm:p-8 flex items-start gap-4 shadow-xs text-left cursor-pointer transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
            >
              <div className="w-14 h-14 rounded-full bg-gray-200 overflow-hidden relative shadow-xs shrink-0 ring-2 ring-transparent group-hover:ring-gray-300 transition-all">
                {story.authorAvatarUrl ? (
                  <Image
                    src={formatAssetUrl(story.authorAvatarUrl)}
                    alt={story.authorName || "Author"}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-700 font-bold text-lg">
                    {(story.authorName || story.authorEmail || "A").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-gray-950 group-hover:underline decoration-gray-400 underline-offset-2">
                  Written by {story.authorName || story.authorEmail}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">{story.authorBio}</p>
                <span className="inline-block text-xs font-semibold text-emerald-700 mt-2.5 group-hover:underline">
                  View author profile
                </span>
              </div>
            </button>
          )}

          {/* Reader Discussion / Comments Section */}
          <section id="comments-section" className="max-w-3xl mx-auto mt-14 pt-8 border-t border-gray-200">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-xl font-bold text-gray-950 flex items-center gap-2">
                {story.commentsEnabled === false ? (
                  <MessageSquareOff className="w-5 h-5 text-gray-400" />
                ) : (
                  <MessageSquare className="w-5 h-5 text-gray-700" />
                )}
                <span>Discussion ({commentCount})</span>
              </h2>

              {["ADMIN", "EDITOR", "MODERATOR"].includes(userRoleUpper) && (
                <button
                  type="button"
                  onClick={handleToggleComments}
                  disabled={togglingComments}
                  className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold border shadow-2xs transition-colors cursor-pointer disabled:opacity-60 ${
                    story.commentsEnabled === false
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                      : "bg-white border-gray-300 text-gray-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
                  }`}
                >
                  {story.commentsEnabled === false ? (
                    <>
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span>{togglingComments ? "Updating..." : "Turn On Comments"}</span>
                    </>
                  ) : (
                    <>
                      <MessageSquareOff className="w-3.5 h-3.5 shrink-0" />
                      <span>{togglingComments ? "Updating..." : "Turn Off Comments"}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {commentError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{commentError}</span>
              </div>
            )}

            {/* Post comment input box (or disabled notice) */}
            {story.commentsEnabled === false ? (
              <div className="mb-8 bg-gray-50 border border-gray-200 rounded-2xl p-5 flex items-center gap-3 text-gray-600">
                <div className="w-9 h-9 rounded-full bg-gray-200/80 flex items-center justify-center shrink-0">
                  <MessageSquareOff className="w-4 h-4 text-gray-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">Comments are turned off</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    The editorial team has disabled new comments on this work.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePostComment} className="mb-8">
                <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs focus-within:border-gray-400 transition-colors">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={user ? "Join the conversation... share your literary insights." : "Sign in to leave a comment on this work..."}
                    rows={3}
                    className="w-full text-sm text-gray-900 placeholder-gray-400 resize-none outline-none font-sans"
                  />
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-2">
                    <span className="text-[11px] text-gray-400">Respectful literary discussion is welcomed.</span>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      loading={submittingComment}
                      disabled={!newComment.trim()}
                      icon={<Send className="w-3.5 h-3.5" />}
                      iconPosition="right"
                      className="text-xs shadow-xs"
                    >
                      Post Comment
                    </Button>
                  </div>
                </div>
              </form>
            )}

            {/* Comments List */}
            <div className="space-y-4">
              {comments.length === 0 ? (
                story.commentsEnabled === false ? null : (
                  <div className="bg-gray-50 border border-gray-200 rounded-2xl p-8 text-center text-xs text-gray-500">
                    No comments yet. Be the first to share your thoughts on this work!
                  </div>
                )
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="bg-white border border-gray-200 rounded-2xl p-4.5 shadow-xs flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden relative shrink-0">
                          {comment.userAvatarUrl ? (
                            <Image src={comment.userAvatarUrl} alt={comment.userName || "Reader"} fill unoptimized className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-700 font-bold text-xs">
                              {(comment.userName || "Reader").charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-900 leading-tight">
                            {comment.userName || "Reader"}
                          </p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {new Date(comment.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* If user is comment owner, allow delete */}
                        {user && user.id === comment.userId && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors cursor-pointer rounded-lg hover:bg-gray-50"
                            title="Delete comment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Report Comment Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setReportingCommentId(comment.id);
                            setReportModalOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors cursor-pointer rounded-lg hover:bg-gray-50"
                          title="Report comment"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-gray-800 leading-relaxed font-sans whitespace-pre-wrap pl-10">
                      {comment.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </article>
      </main>

      {/* Related Works Swiper Section */}
      {relatedStories.length > 0 && (
        <section className="bg-white border-t border-gray-200 py-16 mt-16 overflow-hidden">
          <div className="container px-4 mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-[11px] font-semibold tracking-wider uppercase text-gray-400 block mb-1">
                  Keep Exploring
                </span>
                <h3 className="text-xl sm:text-2xl font-semibold text-gray-950">
                  {carouselTitle}
                </h3>
              </div>

              {/* Navigation Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => swiperInstance?.slidePrev()}
                  className="w-10 h-10 rounded-full border border-gray-300 bg-white flex items-center justify-center text-gray-700 hover:bg-gray-100 transition-all cursor-pointer shadow-xs"
                  aria-label="Previous Work"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperInstance?.slideNext()}
                  className="w-10 h-10 rounded-full border border-gray-300 bg-white flex items-center justify-center text-gray-700 hover:bg-gray-100 transition-all cursor-pointer shadow-xs"
                  aria-label="Next Work"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <Swiper
              modules={[Navigation]}
              onSwiper={setSwiperInstance}
              spaceBetween={20}
              slidesPerView={1.3}
              breakpoints={{
                640: { slidesPerView: 2.5, spaceBetween: 16 },
                768: { slidesPerView: 3.5, spaceBetween: 20 },
                1024: { slidesPerView: 5, spaceBetween: 20 },
              }}
              className="w-full !pb-4 overflow-visible [&_.swiper-wrapper]:items-stretch"
            >
              {relatedStories.map((otherStory) => {
                const isVideo =
                  otherStory.submissionType?.toUpperCase() === "VIDEO" ||
                  otherStory.category?.toLowerCase() === "video";
                const isPainting =
                  otherStory.submissionType?.toUpperCase() === "PAINTING" ||
                  otherStory.category?.toLowerCase() === "painting" ||
                  otherStory.category?.toLowerCase() === "art";

                let imageSource = otherStory.coverImageUrl || (isPainting ? otherStory.mediaUrl : null);
                if (!imageSource && isVideo && otherStory.mediaUrl) {
                  const ytMatch = otherStory.mediaUrl.match(
                    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
                  );
                  if (ytMatch && ytMatch[1]) {
                    imageSource = `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
                  }
                }
                if (!imageSource) {
                  imageSource = otherStory.mediaUrl || "/images/stories/ramachi.jpg";
                }
                if (imageSource && imageSource.startsWith("/")) {
                  imageSource = formatAssetUrl(imageSource);
                }

                return (
                  <SwiperSlide key={otherStory.id} className="!h-auto !flex !flex-col">
                    <Link
                      href={`/works/${otherStory.slug || otherStory.id}`}
                      className="flex flex-col flex-1 h-full w-full bg-white border border-gray-200 rounded-2xl p-4 hover:shadow-md transition-all duration-300 group/card cursor-pointer shadow-xs"
                    >
                      <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-gray-100 mb-3 shadow-xs shrink-0">
                        <Image
                          src={imageSource}
                          alt={otherStory.title}
                          fill
                          unoptimized
                          className="object-cover object-top group-hover/card:scale-[1.03] transition-transform duration-500"
                        />

                        <div className="absolute top-2 left-2 z-10">
                          <span className="bg-[#E4F953] text-[#040706] font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-lg shadow-xs">
                            {(isPainting ? "Visual Arts" : isVideo ? "Video" : (otherStory.category || "Article")).toUpperCase()}
                          </span>
                        </div>

                        {/* Video play indicator */}
                        {isVideo && (
                          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                            <div className="w-10 h-10 rounded-full bg-white/75 backdrop-blur-xs flex items-center justify-center shadow-md group-hover/card:scale-110 transition-transform">
                              <Play className="w-4 h-4 fill-current ml-0.5 text-gray-900" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-gray-950 tracking-tight leading-snug line-clamp-2 group-hover/card:text-gray-700 transition-colors">
                            {otherStory.title}
                          </h4>
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <User className="w-3 h-3 text-gray-400 shrink-0" />
                            <span className="truncate">By {otherStory.authorName || otherStory.authorEmail || "Unknown Author"}</span>
                          </p>
                        </div>

                        <div className="pt-2 border-t border-gray-100 flex items-center justify-end text-xs mt-auto">
                          <span className="font-bold text-[11px] text-gray-900 group-hover/card:text-black flex items-center gap-1">
                            {isVideo ? "Watch Video" : isPainting ? "View Visual Arts" : "Explore Work"}
                            <ArrowRight className="w-3 h-3 transition-transform group-hover/card:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>
        </section>
      )}

      {/* Content Moderation Report Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-poppins animate-in fade-in duration-200">
          <div className="bg-white border border-gray-200 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative">
            <button
              onClick={() => {
                setReportModalOpen(false);
                setReportingCommentId(null);
              }}
              className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {reportSuccess ? (
              <div className="py-8 text-center">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-950 mb-2">Report Submitted</h3>
                <p className="text-sm text-gray-500 max-w-xs mx-auto">
                  Thank you for keeping our platform safe. Our editorial team will review this report shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-950">
                    {reportingCommentId ? "Report Comment" : "Report Work"}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Help us maintain high editorial and community standards.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Reason for Report</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-black"
                  >
                    <option value="INAPPROPRIATE">Inappropriate Content</option>
                    <option value="SPAM">Spam or Misleading</option>
                    <option value="COPYRIGHT">Copyright or Plagiarism</option>
                    <option value="HARASSMENT">Harassment or Hate Speech</option>
                    <option value="OTHER">Other Issue</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Additional Details (Optional)</label>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide additional context for the editorial review team..."
                    rows={3}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 resize-none outline-none focus:border-black"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setReportModalOpen(false);
                      setReportingCommentId(null);
                    }}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={submittingReport}
                    className="text-xs shadow-xs"
                  >
                    Submit Report
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Author Profile Popup Modal */}
      <AuthorProfileModal
        isOpen={authorModalOpen}
        onClose={() => setAuthorModalOpen(false)}
        name={story.authorName || story.authorEmail}
        bio={story.authorBio}
        avatarUrl={story.authorAvatarUrl}
      />

      {/* Auth Modal for Unauthenticated Readers */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        redirectTo={`/works/${story.id}`}
        onSuccess={(u) => {
          setUser(u);
          fetchEngagement(story.id);
        }}
      />

      {/* Student Verification Modal — page-level so it survives FreemiumPaywall unmount */}
      {studentModalOpen && (
        <StudentVerificationModal
          isOpen={studentModalOpen}
          onClose={() => setStudentModalOpen(false)}
        />
      )}

      {/* ── Author Dispute Response / Clarification Modal ── */}
      {disputeResponseModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins"
          onClick={() => setDisputeResponseModalOpen(false)}
        >
          <div
            className="relative w-full max-w-xl bg-white rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-950">Dispute Clarification</h3>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1 font-medium">
                    "{story.title}"
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDisputeResponseModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 space-y-2">
              <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                Dispute Investigation Notice
              </p>
              <p className="text-amber-800 leading-relaxed">
                Provide your clarification, context, or evidence supporting your original work. The editorial board will evaluate your submission during the review.
              </p>
              {story.disputeInfo?.editorialNote && (
                <div className="mt-2 pt-2 border-t border-amber-200">
                  <strong className="text-amber-950">Editor's Note:</strong>
                  <p className="italic mt-0.5 text-amber-900">{story.disputeInfo.editorialNote}</p>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmitDisputeClarification} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Your Explanation / Clarification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={5}
                  required
                  placeholder="Provide detailed explanation, context, sources, or clarification verifying your authorship..."
                  value={disputeResponseText}
                  onChange={(e) => setDisputeResponseText(e.target.value)}
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl text-xs sm:text-sm text-gray-900 outline-none focus:border-black focus:bg-white transition-all resize-y font-normal"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={submittingDisputeResponse}
                  onClick={() => setDisputeResponseModalOpen(false)}
                  className="h-9 px-4 rounded-full text-xs font-semibold border border-gray-300 text-gray-700 hover:bg-gray-100 cursor-pointer shadow-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submittingDisputeResponse || !disputeResponseText.trim()}
                  className="h-9 px-5 rounded-full text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                  icon={<Send className="w-3.5 h-3.5" />}
                  iconPosition="left"
                >
                  {submittingDisputeResponse ? "Submitting..." : "Submit Clarification"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
