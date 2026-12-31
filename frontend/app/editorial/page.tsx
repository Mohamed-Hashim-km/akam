"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import akamLogo from "@/public/images/akamdigital.png";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

const EditionFlipbook = dynamic(() => import("@/components/EditionFlipbook"), { ssr: false });
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  User,
  Clock,
  BookOpen,
  Users,
  Bell,
  Settings,
  Menu,
  X,
  Search,
  ArrowLeft,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Lock,
  Layers,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Trash2,
  RefreshCw,
  LogOut,
  Calendar,
  Archive,
  Tag,
  Plus,
  ChevronLeft,
  Flag,
  Video,
  Palette,
  Mail,
  MessageSquare,
  Inbox,
  FileText,
  Edit3,
  Pencil,
  UserPlus,
  Upload,
  Image as ImageIcon,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
  Quote,
  Undo,
  Redo,
  RemoveFormatting,
  Save,
  Globe,
  Loader2,
  AlertCircle,
  Star,
  GraduationCap,
  Play,
  CreditCard,
  PenLine,
  EyeOff,
  MapPin,
  Phone,
  Images,
  Download,
  RotateCcw,
  ScrollText,
  ClipboardList,
  Activity,
  FileSpreadsheet,
  Filter,
  ZoomIn,
  Maximize2,
} from "lucide-react";
import Button from "@/components/ui/Button";
import AuthModal from "@/components/AuthModal";
import { API_BASE_URL, apiFetch, formatAssetUrl } from "@/lib/config";
import SubscriptionManagementPanel from "@/components/SubscriptionManagementPanel";
import ImageLightboxModal from "@/components/ImageLightboxModal";
import { getYouTubeThumbnail } from "@/lib/youtube";

interface PendingStory {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  content: string;
  category?: string;
  coverImageUrl: string | null;
  submissionType?: "STORY" | "PAINTING" | "VIDEO";
  mediaUrl?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "DRAFT" | "APPROVED_EMAGAZINE" | "PUBLISHED_EMAGAZINE" | "UNPUBLISHED";
  isFeatured?: boolean;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  authorName: string | null;
  authorEmail: string;
}

interface RosterUser {
  id: string;
  email: string;
  name: string | null;
  phone?: string | null;
  privacyPolicyAccepted?: boolean;
  bio: string | null;
  avatarUrl: string | null;
  role: "READER" | "AUTHOR" | "EDITOR" | "ADMIN" | "MODERATOR";
  isFeatured?: boolean;
  sortOrder?: number;
  isShadowBanned?: boolean;
  createdAt?: string;
}

interface ReportItem {
  id: string;
  storyId?: string | null;
  commentId?: string | null;
  storyTitle?: string | null;
  storySlug?: string | null;
  commentContent?: string | null;
  reporterId: string;
  reporterName: string | null;
  reporterEmail: string;
  reason: string;
  details: string | null;
  status: "PENDING" | "RESOLVED" | "DISMISSED" | "DISPUTED";
  authorResponse?: string | null;
  authorRespondedAt?: string | null;
  disputeExpiresAt?: string | null;
  disputedAt?: string | null;
  editorialNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ContactInquiryItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  status: "PENDING" | "RESOLVED" | "DISMISSED";
  createdAt: string;
  updatedAt: string;
}

function formatDateTime(dateStr?: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

type TabType =
  | "queue"
  | "student-verifications"
  | "subscriptions"
  | "emagazine"
  | "reports"
  | "inquiries"
  | "catalog"
  | "authors"
  | "categories"
  | "notifications"
  | "logs"
  | "settings"
  | "editors-note"
  | "communities"
  | "events"
  | "books"
  | "media"
  | "editions"
  | "reviews";

function PaginationFooter({
  meta,
  onPageChange,
}: {
  meta: { total: number; page: number; limit: number; totalPages: number };
  onPageChange: (newPage: number) => void;
}) {
  if (!meta || meta.totalPages <= 1) return null;

  const startItem = (meta.page - 1) * meta.limit + 1;
  const endItem = Math.min(meta.page * meta.limit, meta.total);
  const totalPages = meta.totalPages;
  const currentPage = Math.min(Math.max(1, meta.page), totalPages);

  const getPageNumbers = (): (number | "ellipsis-left" | "ellipsis-right")[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, "ellipsis-right", totalPages];
    }

    if (currentPage >= totalPages - 3) {
      return [1, "ellipsis-left", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }

    return [1, "ellipsis-left", currentPage - 1, currentPage, currentPage + 1, "ellipsis-right", totalPages];
  };

  const pages = getPageNumbers();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200 mt-6 font-poppins">
      <p className="text-xs text-gray-500 font-medium text-center sm:text-left">
        Showing <span className="font-semibold text-gray-900">{startItem}</span> to <span className="font-semibold text-gray-900">{endItem}</span> of{" "}
        <span className="font-semibold text-gray-900">{meta.total}</span> entries
      </p>

      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="h-8 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-2xs"
        >
          <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Previous</span>
        </button>

        {pages.map((p, idx) => {
          if (p === "ellipsis-left" || p === "ellipsis-right") {
            return (
              <span
                key={`${p}-${idx}`}
                className="w-8 h-8 flex items-center justify-center text-xs font-bold text-gray-400 select-none"
              >
                ...
              </span>
            );
          }

          const isCurrent = p === currentPage;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={isCurrent ? "page" : undefined}
              className={`w-8 h-8 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center cursor-pointer ${
                isCurrent
                  ? "bg-black text-white shadow-xs"
                  : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
              }`}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="h-8 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-2xs"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
}

function EditorialDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Auth & RBAC State
  const [user, setUser] = useState<any>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("akam_user");
        return saved ? JSON.parse(saved) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (typeof window !== "undefined") {
      const urlTab = searchParams.get("tab") as TabType;
      if (urlTab) return urlTab;
      const savedTab = sessionStorage.getItem("akam_editorial_active_tab") as TabType;
      if (savedTab) return savedTab;
    }
    return "queue";
  });

  const triggerRevalidation = (tag?: string) => {
    const url = tag ? `/api/revalidate?path=/&tag=${encodeURIComponent(tag)}` : `/api/revalidate?path=/`;
    fetch(url, { method: "POST" }).catch(() => {
      fetch(url).catch(() => {});
    });
  };

  const [currentPage, setCurrentPage] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const urlPage = searchParams.get("page");
      if (urlPage) return parseInt(urlPage, 10) || 1;
      const urlTab = searchParams.get("tab") || sessionStorage.getItem("akam_editorial_active_tab") || "queue";
      const savedPage = sessionStorage.getItem(`akam_editorial_page_${urlTab}`);
      if (savedPage) return parseInt(savedPage, 10) || 1;
    }
    return 1;
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const mainRef = React.useRef<HTMLElement>(null);
  const activeTabRef = React.useRef(activeTab);
  const currentPageRef = React.useRef(currentPage);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);
  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    const tabFromUrl = searchParams.get("tab") as TabType;
    const pageFromUrlStr = searchParams.get("page");
    const subTabFromUrl = searchParams.get("subTab");

    if (subTabFromUrl === "published") {
      setEmagazineSubTab("PUBLISHED");
    } else if (subTabFromUrl === "pending") {
      setEmagazineSubTab("PENDING");
    }

    let currentTab = tabFromUrl;
    if (currentTab === "student-verifications") {
      router.replace(`/editorial?tab=subscriptions&subTab=verifications${pageFromUrlStr ? `&page=${pageFromUrlStr}` : ""}`, { scroll: false });
      return;
    }
    if (!currentTab && typeof window !== "undefined") {
      const savedTab = sessionStorage.getItem("akam_editorial_active_tab") as TabType;
      if (savedTab) currentTab = savedTab;
    }
    if (!currentTab) currentTab = user?.role === "MODERATOR" ? "reports" : "queue";

    // Enforce role access: MODERATOR can only access reports and communities tabs
    if (user?.role === "MODERATOR" && currentTab !== "reports" && currentTab !== "communities") {
      router.replace(`/editorial?tab=reports&page=1`, { scroll: false });
      return;
    }

    let pageNum = pageFromUrlStr ? parseInt(pageFromUrlStr, 10) : 0;
    if (!pageNum && typeof window !== "undefined") {
      const savedPage = sessionStorage.getItem(`akam_editorial_page_${currentTab}`);
      if (savedPage) pageNum = parseInt(savedPage, 10);
    }
    if (!pageNum || isNaN(pageNum)) pageNum = 1;

    if (typeof window !== "undefined") {
      sessionStorage.setItem("akam_editorial_active_tab", currentTab);
      sessionStorage.setItem(`akam_editorial_page_${currentTab}`, String(pageNum));
    }

    setActiveTab((prev) => (prev !== currentTab ? currentTab : prev));
    setCurrentPage((prev) => (prev !== pageNum ? pageNum : prev));
  }, [searchParams, user?.role]);

  useEffect(() => {
    if (user?.role === "MODERATOR" && activeTab !== "reports" && activeTab !== "communities") {
      setActiveTab("reports");
      router.replace(`/editorial?tab=reports&page=1`, { scroll: false });
    }
  }, [user?.role, activeTab]);

  const handleTabChange = (tab: TabType) => {
    if (user?.role === "MODERATOR" && tab !== "reports" && tab !== "communities") {
      return;
    }
    let savedPage = 1;
    if (typeof window !== "undefined") {
      sessionStorage.setItem("akam_editorial_active_tab", tab);
      const sp = sessionStorage.getItem(`akam_editorial_page_${tab}`);
      if (sp) {
        const parsed = parseInt(sp, 10);
        if (!isNaN(parsed) && parsed > 0) savedPage = parsed;
      } else {
        sessionStorage.setItem(`akam_editorial_page_${tab}`, "1");
      }
    }
    setActiveTab(tab);
    setCurrentPage(savedPage);
    setSearchQuery("");
    setMobileSidebarOpen(false);
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    router.push(`/editorial?tab=${tab}&page=${savedPage}`, { scroll: false });
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("akam_editorial_active_tab", activeTab);
      sessionStorage.setItem(`akam_editorial_page_${activeTab}`, String(newPage));
    }
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    const subTabQuery = activeTab === "emagazine" ? `&subTab=${emagazineSubTab.toLowerCase()}` : "";
    router.push(`/editorial?tab=${activeTab}${subTabQuery}&page=${newPage}`, { scroll: false });
  };

  // Auth & RBAC State
  const [authChecking, setAuthChecking] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("akam_user");
        const parsed = saved ? JSON.parse(saved) : null;
        if (parsed && ["EDITOR", "ADMIN", "MODERATOR"].includes(parsed.role)) {
          return false;
        }
      } catch {
        return true;
      }
    }
    return true;
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Data & Metadata State (Server-Side Paginated & Searched)
  const [pendingStories, setPendingStories] = useState<PendingStory[]>([]);
  const [queueMeta, setQueueMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [queueTypeFilter, setQueueTypeFilter] = useState<"ALL" | "STORY" | "PAINTING" | "VIDEO">("ALL");

  const [emagazineStories, setEmagazineStories] = useState<PendingStory[]>([]);
  const [emagazineMeta, setEmagazineMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [emagazinePendingCount, setEmagazinePendingCount] = useState<number>(0);
  const [emagazinePublishedCount, setEmagazinePublishedCount] = useState<number>(0);
  const [emagazineSubTab, setEmagazineSubTab] = useState<"PENDING" | "PUBLISHED">(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("subTab");
      if (p === "published") return "PUBLISHED";
    }
    return "PENDING";
  });

  const handleEmagazineSubTabChange = (newSubTab: "PENDING" | "PUBLISHED") => {
    setEmagazineSubTab(newSubTab);
    setEmagazineStories([]);
    setCurrentPage(1);
    setSearchQuery("");
    router.push(`/editorial?tab=emagazine&subTab=${newSubTab.toLowerCase()}&page=1`, { scroll: false });
    fetchDashboardData("emagazine", 1, "", newSubTab);
  };

  const [allStories, setAllStories] = useState<PendingStory[]>([]);
  const [catalogMeta, setCatalogMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [catalogStatusFilter, setCatalogStatusFilter] = useState<"ALL" | "APPROVED" | "UNPUBLISHED">("ALL");
  const [catalogTypeFilter, setCatalogTypeFilter] = useState<"ALL" | "STORY" | "PAINTING" | "VIDEO">("ALL");
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<string>("ALL");
  const [catalogSortBy, setCatalogSortBy] = useState<"newest" | "oldest">("newest");
  const [catalogCounts, setCatalogCounts] = useState<{ all: number; published: number; unpublished: number }>({
    all: 0,
    published: 0,
    unpublished: 0,
  });
  const [catalogLoadingMore, setCatalogLoadingMore] = useState(false);
  const catalogSentinelRef = React.useRef<HTMLDivElement | null>(null);

  // Unpublish reason modal
  const [unpublishTarget, setUnpublishTarget] = useState<{ id: string; title: string } | null>(null);
  const [unpublishReason, setUnpublishReason] = useState("");
  const [unpublishSaving, setUnpublishSaving] = useState(false);
  const [unpublishError, setUnpublishError] = useState<string | null>(null);

  const [allUsers, setAllUsers] = useState<RosterUser[]>([]);
  const [authorsMeta, setAuthorsMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [authorSortField, setAuthorSortField] = useState<"role" | "status" | "name" | "createdAt" | null>(null);
  const [authorSortOrder, setAuthorSortOrder] = useState<"asc" | "desc">("asc");

  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [categoriesMeta, setCategoriesMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [allPlatformCategories, setAllPlatformCategories] = useState<any[]>([]);

  const [reportsList, setReportsList] = useState<ReportItem[]>([]);
  const [reportsMeta, setReportsMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [reportStatusFilter, setReportStatusFilter] = useState("ALL");
  const [reportTypeFilter, setReportTypeFilter] = useState("ALL");
  const [pendingReportsCount, setPendingReportsCount] = useState<number>(0);

  // Dispute Work Action Modal
  const [disputeModalReport, setDisputeModalReport] = useState<ReportItem | null>(null);
  const [disputeEditorialReason, setDisputeEditorialReason] = useState("");
  const [disputeActionSaving, setDisputeActionSaving] = useState(false);
  const [disputeActionError, setDisputeActionError] = useState<string | null>(null);

  const [inquiriesList, setInquiriesList] = useState<ContactInquiryItem[]>([]);
  const [inquiriesMeta, setInquiriesMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("ALL");
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiryItem | null>(null);

  // Reader Reviews State
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [reviewsMeta, setReviewsMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [showAddReviewModal, setShowAddReviewModal] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewFormName, setReviewFormName] = useState("");
  const [reviewFormRole, setReviewFormRole] = useState("");
  const [reviewFormQuote, setReviewFormQuote] = useState("");
  const [reviewFormImage, setReviewFormImage] = useState("");
  const [reviewFormPublished, setReviewFormPublished] = useState(true);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [uploadingReviewImage, setUploadingReviewImage] = useState(false);

  const resetReviewForm = () => {
    setEditingReviewId(null);
    setReviewFormName("");
    setReviewFormRole("");
    setReviewFormQuote("");
    setReviewFormImage("");
    setReviewFormPublished(true);
  };

  // Editorial Audit Logs & Notifications State
  const [notificationsList, setNotificationsList] = useState<any[]>([]);
  const [auditLogsMeta, setAuditLogsMeta] = useState<{ total: number; page: number; limit: number; totalPages: number } | null>(null);
  const [auditLogsStats, setAuditLogsStats] = useState<{
    totalEvents: number;
    submissionsCount: number;
    approvalsCount: number;
    moderationCount: number;
    studentPassCount: number;
    subscriptionsCount: number;
    editorialCount?: number;
  }>({
    totalEvents: 0,
    submissionsCount: 0,
    approvalsCount: 0,
    moderationCount: 0,
    studentPassCount: 0,
    subscriptionsCount: 0,
    editorialCount: 0,
  });
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<string>("ALL");
  const [auditSearchQuery, setAuditSearchQuery] = useState<string>("");
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const handleExportAuditLogs = () => {
    if (!notificationsList || notificationsList.length === 0) return;
    const headers = ["ID", "Timestamp", "Category", "Event Type", "Message", "Actor", "Actor Email", "Actor Role", "Target User", "Target Email", "Related Article"];
    const rows = notificationsList.map((item) => [
      item.id,
      new Date(item.createdAt).toISOString(),
      item.category || "EDITORIAL",
      item.type,
      `"${(item.message || "").replace(/"/g, '""')}"`,
      `"${(item.actorName || "").replace(/"/g, '""')}"`,
      item.actorEmail || "",
      item.actorRole || "",
      `"${(item.targetUserName || "").replace(/"/g, '""')}"`,
      item.targetUserEmail || "",
      `"${(item.storyTitle || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `editorial_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Register New Author Modal State
  const [registerAuthorModalOpen, setRegisterAuthorModalOpen] = useState(false);
  const [authorFormName, setAuthorFormName] = useState("");
  const [authorFormEmail, setAuthorFormEmail] = useState("");
  const [authorFormPhone, setAuthorFormPhone] = useState("");
  const [authorFormBio, setAuthorFormBio] = useState("");
  const [authorFormAvatarFile, setAuthorFormAvatarFile] = useState<File | null>(null);
  const [authorFormAvatarPreview, setAuthorFormAvatarPreview] = useState<string | null>(null);
  const [authorFormIsFeatured, setAuthorFormIsFeatured] = useState(false);
  const [authorFormSortOrder, setAuthorFormSortOrder] = useState(0);
  const [savingAuthor, setSavingAuthor] = useState(false);

  // Author Details Modal State
  const [authorDetailsModalOpen, setAuthorDetailsModalOpen] = useState(false);
  const [viewingAuthorDetails, setViewingAuthorDetails] = useState<RosterUser | null>(null);
  const [modalPriorityInput, setModalPriorityInput] = useState<number>(0);

  // Edit Author / User Modal State
  const [editAuthorModalOpen, setEditAuthorModalOpen] = useState(false);
  const [editingAuthorTarget, setEditingAuthorTarget] = useState<RosterUser | null>(null);
  const [authorEditName, setAuthorEditName] = useState("");
  const [authorEditEmail, setAuthorEditEmail] = useState("");
  const [authorEditPhone, setAuthorEditPhone] = useState("");
  const [authorEditBio, setAuthorEditBio] = useState("");
  const [authorEditRole, setAuthorEditRole] = useState<"READER" | "AUTHOR" | "EDITOR" | "MODERATOR">("AUTHOR");
  const [authorEditAvatarFile, setAuthorEditAvatarFile] = useState<File | null>(null);
  const [authorEditAvatarPreview, setAuthorEditAvatarPreview] = useState<string | null>(null);
  const [authorEditIsFeatured, setAuthorEditIsFeatured] = useState(false);
  const [authorEditSortOrder, setAuthorEditSortOrder] = useState(0);
  const [authorEditIsShadowBanned, setAuthorEditIsShadowBanned] = useState(false);
  const [savingEditAuthor, setSavingEditAuthor] = useState(false);
  const editAuthorAvatarInputRef = React.useRef<HTMLInputElement>(null);

  // Delete Author / User Modal State
  const [deleteAuthorModalOpen, setDeleteAuthorModalOpen] = useState(false);
  const [deletingAuthorTarget, setDeletingAuthorTarget] = useState<RosterUser | null>(null);
  const [deletingAuthorLoading, setDeletingAuthorLoading] = useState(false);

  // Author Story Creation Studio Modal State
  const [authorStoryStudioOpen, setAuthorStoryStudioOpen] = useState(false);
  const [editingCatalogStory, setEditingCatalogStory] = useState<any | null>(null);
  const [loadingEditStoryId, setLoadingEditStoryId] = useState<string | null>(null);
  const [storyAuthorTarget, setStoryAuthorTarget] = useState<RosterUser | null>(null);
  const [storyStudioTitle, setStoryStudioTitle] = useState("");
  const [storyStudioDescription, setStoryStudioDescription] = useState("");
  const [storyStudioCategory, setStoryStudioCategory] = useState("Fiction");
  const [storyStudioContent, setStoryStudioContent] = useState("");
  const [storyStudioCoverFile, setStoryStudioCoverFile] = useState<File | null>(null);
  const [storyStudioCoverPreview, setStoryStudioCoverPreview] = useState<string | null>(null);
  const [storyStudioActiveTab, setStoryStudioActiveTab] = useState<"write" | "preview">("write");
  const [savingAuthorStory, setSavingAuthorStory] = useState(false);
  const [uploadingAuthorInlineImage, setUploadingAuthorInlineImage] = useState(false);

  // Add Submission (Painting / Video) Modal for an Author
  const [addSubmissionModalOpen, setAddSubmissionModalOpen] = useState(false);
  const [addSubmissionAuthorTarget, setAddSubmissionAuthorTarget] = useState<RosterUser | null>(null);
  const [addSubmissionType, setAddSubmissionType] = useState<"STORY" | "PAINTING" | "VIDEO">("STORY");
  const [addSubmissionTitle, setAddSubmissionTitle] = useState("");
  const [addSubmissionDescription, setAddSubmissionDescription] = useState("");
  const [addSubmissionCategory, setAddSubmissionCategory] = useState("Art");
  const [addSubmissionVideoUrl, setAddSubmissionVideoUrl] = useState("");
  const [addSubmissionVideoDuration, setAddSubmissionVideoDuration] = useState<string | null>(null);
  const [addSubmissionVideoDurationSeconds, setAddSubmissionVideoDurationSeconds] = useState<number | null>(null);
  const [checkingAddSubmissionVideoDuration, setCheckingAddSubmissionVideoDuration] = useState(false);
  const [addSubmissionVideoDurationError, setAddSubmissionVideoDurationError] = useState<string | null>(null);
  const [addSubmissionPaintingFile, setAddSubmissionPaintingFile] = useState<File | null>(null);
  const [addSubmissionPaintingPreview, setAddSubmissionPaintingPreview] = useState<string | null>(null);
  const [addSubmissionPaintingImages, setAddSubmissionPaintingImages] = useState<Array<{ id: string; file?: File; url?: string; previewUrl: string; name: string }>>([]);
  const [addSubmissionPaintingCoverFile, setAddSubmissionPaintingCoverFile] = useState<File | null>(null);
  const [addSubmissionPaintingCoverPreview, setAddSubmissionPaintingCoverPreview] = useState<string | null>(null);
  const [addSubmissionPaintingCoverRawUrl, setAddSubmissionPaintingCoverRawUrl] = useState<string | null>(null);
  const [savingAddSubmission, setSavingAddSubmission] = useState(false);
  const [addSubmissionError, setAddSubmissionError] = useState<string | null>(null);
  const [addSubmissionSuccess, setAddSubmissionSuccess] = useState<string | null>(null);
  const addSubmissionPaintingRef = React.useRef<HTMLInputElement>(null);
  const addSubmissionPaintingGalleryRef = React.useRef<HTMLInputElement>(null);
  const addSubmissionPaintingCoverRef = React.useRef<HTMLInputElement>(null);

  const authorCoverInputRef = React.useRef<HTMLInputElement>(null);
  const authorInlineInputRef = React.useRef<HTMLInputElement>(null);
  const authorAvatarInputRef = React.useRef<HTMLInputElement>(null);
  const authorEditorRef = React.useRef<HTMLDivElement>(null);

  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    h2: false,
    h3: false,
    unorderedList: false,
    orderedList: false,
    blockquote: false,
  });

  const updateActiveFormats = React.useCallback(() => {
    if (!authorEditorRef.current) return;
    try {
      const formatBlock = (document.queryCommandValue("formatBlock") || "").toString().toLowerCase();
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strikeThrough: document.queryCommandState("strikeThrough"),
        h2: formatBlock === "h2",
        h3: formatBlock === "h3",
        unorderedList: document.queryCommandState("insertUnorderedList"),
        orderedList: document.queryCommandState("insertOrderedList"),
        blockquote: formatBlock === "blockquote",
      });
    } catch {
      // Ignore command state errors
    }
  }, []);

  const [authorLinkModalOpen, setAuthorLinkModalOpen] = useState(false);
  const [authorLinkUrl, setAuthorLinkUrl] = useState("");
  const [authorLinkText, setAuthorLinkText] = useState("");
  const authorSavedRangeRef = React.useRef<Range | null>(null);

  const handleAuthorOpenLinkModal = () => {
    if (typeof window !== "undefined") {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        authorSavedRangeRef.current = sel.getRangeAt(0).cloneRange();
        setAuthorLinkText(sel.toString());
      } else {
        authorSavedRangeRef.current = null;
        setAuthorLinkText("");
      }
    }
    setAuthorLinkUrl("");
    setAuthorLinkModalOpen(true);
  };

  const handleAuthorApplyLink = () => {
    if (!authorLinkUrl.trim()) {
      setAuthorLinkModalOpen(false);
      return;
    }
    let finalUrl = authorLinkUrl.trim();
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = `https://${finalUrl}`;
    }

    if (authorEditorRef.current) {
      authorEditorRef.current.focus();
      if (authorSavedRangeRef.current && typeof window !== "undefined") {
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(authorSavedRangeRef.current);
        }
      }

      const selectionText = window.getSelection()?.toString();
      if (authorLinkText.trim() && (!selectionText || selectionText !== authorLinkText)) {
        const linkHtml = `<a href="${finalUrl}" target="_blank" rel="noopener noreferrer" class="text-emerald-700 underline font-medium hover:text-emerald-900">${authorLinkText}</a>`;
        document.execCommand("insertHTML", false, linkHtml);
      } else {
        document.execCommand("createLink", false, finalUrl);
      }
      setStoryStudioContent(authorEditorRef.current.innerHTML);
    }
    setAuthorLinkModalOpen(false);
  };

  // Flipbook Preview State for Masika Editions
  const [openFlipbookEdition, setOpenFlipbookEdition] = useState<any | null>(null);

  // Community Moderation State
  const [commReportsList, setCommReportsList] = useState<any[]>([]);
  const [commReportsMeta, setCommReportsMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [communitiesList, setCommunitiesList] = useState<any[]>([]);
  const [commSubTab, setCommSubTab] = useState<"reports" | "communities">("communities");

  // Create / Edit Community State
  const [showAddCommModal, setShowAddCommModal] = useState(false);
  const [editingCommSlug, setEditingCommSlug] = useState<string | null>(null);
  const [newCommName, setNewCommName] = useState("");
  const [newCommSlug, setNewCommSlug] = useState("");
  const [newCommDesc, setNewCommDesc] = useState("");
  const [newCommColor, setNewCommColor] = useState("#21B573");
  const [newCommIsActive, setNewCommIsActive] = useState(true);
  const [creatingComm, setCreatingComm] = useState(false);

  // Community Members Modal State
  const [membersModalComm, setMembersModalComm] = useState<any | null>(null);
  const [commMembers, setCommMembers] = useState<any[]>([]);
  const [commMembersMeta, setCommMembersMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [commMembersLoading, setCommMembersLoading] = useState(false);
  const [commMembersSearch, setCommMembersSearch] = useState("");
  const [commMembersError, setCommMembersError] = useState<string | null>(null);
  const [commMemberActionId, setCommMemberActionId] = useState<string | null>(null);
  const [commMembersExporting, setCommMembersExporting] = useState(false);

  // Community Roster Filters & Posts Modal State
  const [commSearchFilter, setCommSearchFilter] = useState("");
  const [commStatusFilter, setCommStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [commTogglingSlug, setCommTogglingSlug] = useState<string | null>(null);
  const [postsModalComm, setPostsModalComm] = useState<any | null>(null);
  const [commPosts, setCommPosts] = useState<any[]>([]);
  const [commPostsMeta, setCommPostsMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [commPostsLoading, setCommPostsLoading] = useState(false);
  const [commPostsStatus, setCommPostsStatus] = useState<"ALL" | "ACTIVE" | "REMOVED">("ALL");
  const [commPostsSearch, setCommPostsSearch] = useState("");
  const [commPostActionId, setCommPostActionId] = useState<string | null>(null);

  // Events & Workshops State
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [eventsMeta, setEventsMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [eventFilterType, setEventFilterType] = useState<string>("ALL");
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showRegistrationsModal, setShowRegistrationsModal] = useState(false);
  const [selectedEventForReg, setSelectedEventForReg] = useState<any | null>(null);
  const [registrationsList, setRegistrationsList] = useState<any[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventFormType, setEventFormType] = useState<"READING_SESSION" | "DISCUSSION" | "WORKSHOP" | "EXHIBITION" | "FILM_SCREENING" | "OTHER" | "PAST_ARCHIVE">("READING_SESSION");
  const [eventStartDate, setEventStartDate] = useState("");
  const [eventEndDate, setEventEndDate] = useState("");
  const [eventFormTitle, setEventFormTitle] = useState("");
  const [eventFormDesc, setEventFormDesc] = useState("");
  const [eventFormLoc, setEventFormLoc] = useState("");
  const [eventFormTime, setEventFormTime] = useState("");
  const [eventFormDay, setEventFormDay] = useState("");
  const [eventFormMonthYear, setEventFormMonthYear] = useState("");
  const [eventFormImage, setEventFormImage] = useState("");
  const [eventFormImages, setEventFormImages] = useState<string[]>([]);
  const [uploadingEventImage, setUploadingEventImage] = useState(false);
  const [eventFormRegisterHref, setEventFormRegisterHref] = useState("");
  const [eventFormVideoUrl, setEventFormVideoUrl] = useState("");
  const [eventFormPublished, setEventFormPublished] = useState(true);
  const [eventFormIsPaid, setEventFormIsPaid] = useState<boolean>(false);
  const [eventFormPrice, setEventFormPrice] = useState<string>("");
  const [pastArchiveMediaType, setPastArchiveMediaType] = useState<"IMAGES" | "VIDEO">("IMAGES");
  const [submittingEvent, setSubmittingEvent] = useState(false);

  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [selectedEventForArchive, setSelectedEventForArchive] = useState<any | null>(null);
  const [archiveMediaType, setArchiveMediaType] = useState<"IMAGES" | "VIDEO">("IMAGES");
  const [archiveImage, setArchiveImage] = useState("");
  const [archiveImages, setArchiveImages] = useState<string[]>([]);
  const [archiveVideoUrl, setArchiveVideoUrl] = useState("");
  const [uploadingArchiveImage, setUploadingArchiveImage] = useState(false);
  const [archivingEvent, setArchivingEvent] = useState(false);

  // Upcoming Book Releases State
  const [booksList, setBooksList] = useState<any[]>([]);
  const [booksMeta, setBooksMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [viewingBookModal, setViewingBookModal] = useState<any | null>(null);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookFormTitle, setBookFormTitle] = useState("");
  const [bookFormAuthor, setBookFormAuthor] = useState("");
  const [bookFormEditionTag, setBookFormEditionTag] = useState("Print Edition");
  const [bookFormDesc, setBookFormDesc] = useState("");
  const [bookFormCoverImage, setBookFormCoverImage] = useState("");
  const [bookFormPreorderLink, setBookFormPreorderLink] = useState("");
  const [bookFormPublished, setBookFormPublished] = useState(true);
  const [submittingBook, setSubmittingBook] = useState(false);
  const [uploadingBookCover, setUploadingBookCover] = useState(false);

  const resetBookForm = () => {
    setEditingBookId(null);
    setBookFormTitle("");
    setBookFormAuthor("");
    setBookFormCoverImage("");
    setBookFormPreorderLink("");
    setBookFormPublished(true);
  };

  const handleBookCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBookCover(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch(`${API_BASE_URL}/uploads/book-cover`, { method: "POST", body: formData });
      if (res.ok) {
        const json = await res.json();
        setBookFormCoverImage(json.url);
      } else {
        alert("Failed to upload cover image.");
      }
    } catch (err) {
      console.error("Error uploading book cover image", err);
      alert("Error uploading cover image.");
    } finally {
      setUploadingBookCover(false);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookFormTitle.trim() || !bookFormAuthor.trim()) return;
    setSubmittingBook(true);
    try {
      const payload: any = {
        title: bookFormTitle.trim(),
        author: bookFormAuthor.trim(),
        isPublished: bookFormPublished,
      };
      if (bookFormCoverImage.trim()) payload.coverImage = bookFormCoverImage.trim();
      if (bookFormPreorderLink.trim()) payload.preorderLink = bookFormPreorderLink.trim();

      const url = editingBookId ? `${API_BASE_URL}/editorial/books/${editingBookId}` : `${API_BASE_URL}/editorial/books`;
      const method = editingBookId ? "PATCH" : "POST";
      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setFeedbackMessage(editingBookId ? "Book release updated successfully!" : "Book release created successfully!");
        triggerRevalidation("books");
        setShowAddBookModal(false);
        resetBookForm();
        fetchDashboardData("books", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to save book release: ${errData.message || res.statusText}`);
      }
    } catch (err: any) {
      console.error("Failed to save book release", err);
      alert(`Error saving book release: ${err.message || err}`);
    } finally {
      setSubmittingBook(false);
    }
  };

  const handleTogglePublishBook = async (id: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/books/${id}/toggle-publish`, {
        method: "PATCH",
      });
      if (res.ok) {
        setFeedbackMessage("Book release publication status updated.");
        triggerRevalidation("books");
        fetchDashboardData("books", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to toggle publish book", err);
    }
  };

  const handleDeleteBook = async (id: string) => {
    if (!confirm("Are you sure you want to delete this book release?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/books/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedbackMessage("Book release deleted successfully.");
        triggerRevalidation("books");
        fetchDashboardData("books", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to delete book", err);
    }
  };

  // Editions (Previous Editions) State
  const [editionsList, setEditionsList] = useState<any[]>([]);
  const [editionsMeta, setEditionsMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [showAddEditionModal, setShowAddEditionModal] = useState(false);
  const [editingEditionId, setEditingEditionId] = useState<string | null>(null);
  const [editionFormTitle, setEditionFormTitle] = useState("");
  const [editionFormPdfUrl, setEditionFormPdfUrl] = useState("");
  const [editionFormCoverImage, setEditionFormCoverImage] = useState("");
  const [editionFormSortOrder, setEditionFormSortOrder] = useState(0);
  const [editionFormPublished, setEditionFormPublished] = useState(true);
  const [submittingEdition, setSubmittingEdition] = useState(false);
  const [uploadingEditionPdf, setUploadingEditionPdf] = useState(false);
  const [uploadingEditionCover, setUploadingEditionCover] = useState(false);
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [seedingEditions, setSeedingEditions] = useState(false);
  const [seedProgress, setSeedProgress] = useState<{
    current: number;
    total: number;
    currentTitle: string;
    created: number;
    skipped: number;
    failed: number;
    done: boolean;
    cancelled: boolean;
    error: string | null;
    failedItems: string[];
  } | null>(null);
  const seedCancelRef = React.useRef(false);
  const seedFolderInputRef = React.useRef<HTMLInputElement>(null);

  const resetEditionForm = () => {
    setEditingEditionId(null);
    setEditionFormTitle("");
    setEditionFormPdfUrl("");
    setEditionFormCoverImage("");
    setEditionFormSortOrder(0);
    setEditionFormPublished(true);
  };

  const handleEditionPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEditionPdf(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch(`${API_BASE_URL}/uploads/pdf`, { method: "POST", body: formData });
      if (res.ok) {
        const json = await res.json();
        setEditionFormPdfUrl(json.url);
      } else {
        alert("Failed to upload PDF. Please try again.");
      }
    } catch (err) {
      console.error("Error uploading edition PDF", err);
      alert("Error uploading PDF.");
    } finally {
      setUploadingEditionPdf(false);
    }
  };

  const handleEditionCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEditionCover(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch(`${API_BASE_URL}/uploads/image`, { method: "POST", body: formData });
      if (res.ok) {
        const json = await res.json();
        setEditionFormCoverImage(json.url);
      } else {
        alert("Failed to upload cover image.");
      }
    } catch (err) {
      console.error("Error uploading cover image", err);
      alert("Error uploading cover image.");
    } finally {
      setUploadingEditionCover(false);
    }
  };

  const handleSaveEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editionFormTitle.trim() || !editionFormPdfUrl.trim() || !editionFormCoverImage.trim()) return;
    setSubmittingEdition(true);
    try {
      const payload: any = {
        title: editionFormTitle.trim(),
        pdfUrl: editionFormPdfUrl.trim(),
        coverImage: editionFormCoverImage.trim(),
        isPublished: editionFormPublished,
        sortOrder: editionFormSortOrder,
      };

      const url = editingEditionId ? `${API_BASE_URL}/editorial/editions/${editingEditionId}` : `${API_BASE_URL}/editorial/editions`;
      const method = editingEditionId ? "PATCH" : "POST";
      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setFeedbackMessage(editingEditionId ? "Edition updated successfully!" : "Edition created successfully!");
        triggerRevalidation("editions");
        setShowAddEditionModal(false);
        resetEditionForm();
        fetchDashboardData("editions", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to save edition: ${errData.message || res.statusText}`);
      }
    } catch (err: any) {
      alert(`Error saving edition: ${err.message || err}`);
    } finally {
      setSubmittingEdition(false);
    }
  };

  const handleTogglePublishEdition = async (id: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/editions/${id}/toggle-publish`, { method: "PATCH" });
      if (res.ok) {
        setFeedbackMessage("Edition publication status updated.");
        triggerRevalidation("editions");
        fetchDashboardData("editions", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to toggle publish edition", err);
    }
  };

  const handleDeleteEdition = async (id: string) => {
    if (!confirm("Are you sure you want to delete this edition?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/editions/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFeedbackMessage("Edition deleted successfully.");
        triggerRevalidation("editions");
        fetchDashboardData("editions", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to delete edition", err);
    }
  };

  const handleSeedFromLocalFolder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0 || seedingEditions) return;

    setShowSeedModal(false);
    setSeedingEditions(true);
    seedCancelRef.current = false;
    setSeedProgress({
      current: 0,
      total: 0,
      currentTitle: "Reading selected folder…",
      created: 0,
      skipped: 0,
      failed: 0,
      done: false,
      cancelled: false,
      error: null,
      failedItems: [],
    });

    try {
      // Map files by normalized path relative to the selected root folder (e.g. "pdfs/foo.pdf", "covers/foo.jpg")
      const fileMap = new Map<string, File>();
      let manifestFile: File | null = null;

      for (const file of files) {
        const rawRel = (file as any).webkitRelativePath || file.name;
        const normalized = String(rawRel).replace(/\\/g, "/");
        const parts = normalized.split("/").filter(Boolean);
        const rel = parts.length > 1 ? parts.slice(1).join("/") : parts[0];
        fileMap.set(rel, file);
        if (rel === "manifest.json") {
          manifestFile = file;
        }
      }

      if (!manifestFile) {
        throw new Error(
          "manifest.json not found in the selected folder. Please select the prepared-editions folder (which contains manifest.json, pdfs/, and covers/).",
        );
      }

      const manifestText = await manifestFile.text();
      const manifest = JSON.parse(manifestText);
      const manifestItems: Array<{
        title: string;
        slug: string;
        pdfFile: string;
        coverFile: string;
        sortOrder?: number;
      }> = Array.isArray(manifest?.items) ? manifest.items : [];

      if (manifestItems.length === 0) {
        throw new Error("manifest.json contains no editions to upload.");
      }

      // Fetch existing titles so duplicates are skipped automatically
      const existingRes = await apiFetch(`${API_BASE_URL}/editorial/editions?page=1&limit=1000`);
      if (!existingRes.ok) {
        throw new Error(`Could not fetch existing editions (HTTP ${existingRes.status}).`);
      }
      const existingJson = await existingRes.json();
      const existingRows: any[] = Array.isArray(existingJson?.data)
        ? existingJson.data
        : Array.isArray(existingJson)
        ? existingJson
        : [];
      const existingTitles = new Set(
        existingRows.map((row) => String(row?.title || "").trim().toLowerCase()),
      );

      const pendingItems = manifestItems.filter(
        (item) => !existingTitles.has(String(item.title || "").trim().toLowerCase()),
      );
      const alreadyCount = manifestItems.length - pendingItems.length;

      if (pendingItems.length === 0) {
        setSeedProgress({
          current: manifestItems.length,
          total: manifestItems.length,
          currentTitle: "",
          created: 0,
          skipped: alreadyCount,
          failed: 0,
          done: true,
          cancelled: false,
          error: null,
          failedItems: [],
        });
        setFeedbackMessage(`All ${manifestItems.length} editions from this folder already exist.`);
        setTimeout(() => setFeedbackMessage(null), 4000);
        return;
      }

      const skippedInManifest = Array.isArray(manifest?.skipped) ? manifest.skipped.length : 0;
      const manifestNote = skippedInManifest > 0 ? `\n(${skippedInManifest} blank source PDF was skipped during preparation.)` : "";
      const confirmed = confirm(
        `Upload & publish ${pendingItems.length} edition(s) from your computer?\n${alreadyCount} already exist on the site and will be skipped.${manifestNote}`,
      );
      if (!confirmed) {
        setSeedProgress(null);
        return;
      }

      let created = 0;
      let skipped = alreadyCount;
      let failed = 0;
      let cancelled = false;
      const failedItems: string[] = [];

      for (let i = 0; i < pendingItems.length; i++) {
        if (seedCancelRef.current) {
          cancelled = true;
          break;
        }
        const item = pendingItems[i];
        setSeedProgress({
          current: i,
          total: pendingItems.length,
          currentTitle: item.title,
          created,
          skipped,
          failed,
          done: false,
          cancelled: false,
          error: null,
          failedItems: [...failedItems],
        });

        const pdfKey = String(item.pdfFile || "").replace(/\\/g, "/");
        const coverKey = String(item.coverFile || "").replace(/\\/g, "/");
        const pdfFile = fileMap.get(pdfKey);
        const coverFile = fileMap.get(coverKey);

        if (!pdfFile || !coverFile) {
          failed += 1;
          failedItems.push(
            `${item.title}: missing ${!pdfFile ? pdfKey : ""}${!pdfFile && !coverFile ? " and " : ""}${!coverFile ? coverKey : ""} in selected folder`,
          );
          continue;
        }

        try {
          // 1. Upload cover image -> covers/ (R2 public in production)
          const coverForm = new FormData();
          coverForm.append("file", coverFile);
          const coverRes = await apiFetch(`${API_BASE_URL}/uploads/edition-cover`, {
            method: "POST",
            body: coverForm,
          });
          if (!coverRes.ok) {
            const errData = await coverRes.json().catch(() => ({}));
            throw new Error(`Cover upload failed (${coverRes.status}): ${errData.message || coverRes.statusText}`);
          }
          const { url: coverUrl } = await coverRes.json();

          // 2. Upload PDF -> pdfs/ (R2 private in production)
          const pdfForm = new FormData();
          pdfForm.append("file", pdfFile);
          const pdfRes = await apiFetch(`${API_BASE_URL}/uploads/pdf`, {
            method: "POST",
            body: pdfForm,
          });
          if (!pdfRes.ok) {
            const errData = await pdfRes.json().catch(() => ({}));
            throw new Error(`PDF upload failed (${pdfRes.status}): ${errData.message || pdfRes.statusText}`);
          }
          const { url: pdfUrl } = await pdfRes.json();

          // 3. Create published edition record
          const createRes = await apiFetch(`${API_BASE_URL}/editorial/editions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: item.title,
              pdfUrl,
              coverImage: coverUrl,
              isPublished: true,
              sortOrder: item.sortOrder ?? 100,
            }),
          });
          if (!createRes.ok) {
            const errData = await createRes.json().catch(() => ({}));
            throw new Error(`Save failed (${createRes.status}): ${errData.message || createRes.statusText}`);
          }

          created += 1;
        } catch (itemErr: any) {
          failed += 1;
          failedItems.push(`${item.title}: ${itemErr?.message || String(itemErr)}`);
        }
      }

      setSeedProgress({
        current: cancelled ? created + failed : pendingItems.length,
        total: pendingItems.length,
        currentTitle: "",
        created,
        skipped,
        failed,
        done: true,
        cancelled,
        error: null,
        failedItems,
      });

      triggerRevalidation("editions");
      fetchDashboardData("editions", 1, searchQuery);
      setFeedbackMessage(
        cancelled
          ? `Upload paused: ${created} added, ${skipped} skipped, ${failed} failed.`
          : `Upload complete: ${created} added, ${skipped} skipped${failed ? `, ${failed} failed` : ""}.`,
      );
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: any) {
      setSeedProgress({
        current: 0,
        total: 0,
        currentTitle: "",
        created: 0,
        skipped: 0,
        failed: 0,
        done: true,
        cancelled: false,
        error: err?.message || "Failed to read selected folder.",
        failedItems: [],
      });
    } finally {
      setSeedingEditions(false);
    }
  };

  const handleSeedEditions = async () => {
    if (seedingEditions) return;
    setShowSeedModal(false);
    setSeedingEditions(true);
    seedCancelRef.current = false;
    setSeedProgress({
      current: 0,
      total: 0,
      currentTitle: "Checking prepared editions on server…",
      created: 0,
      skipped: 0,
      failed: 0,
      done: false,
      cancelled: false,
      error: null,
      failedItems: [],
    });

    try {
      const statusRes = await apiFetch(`${API_BASE_URL}/editorial/editions/seed-status`);
      if (!statusRes.ok) {
        const errData = await statusRes.json().catch(() => ({}));
        throw new Error(errData.message || `Failed to check seed status (HTTP ${statusRes.status})`);
      }
      const status = await statusRes.json();

      if (!status.available) {
        setSeedProgress({
          current: 0,
          total: 0,
          currentTitle: "",
          created: 0,
          skipped: 0,
          failed: 0,
          done: true,
          cancelled: false,
          error: status.message || "No prepared-editions/manifest.json found on the server.",
          failedItems: [],
        });
        return;
      }

      const pendingItems: Array<{ slug: string; title: string }> = (status.items || []).filter(
        (item: any) => !item.alreadySeeded,
      );

      if (pendingItems.length === 0) {
        setSeedProgress({
          current: status.total || 0,
          total: status.total || 0,
          currentTitle: "",
          created: 0,
          skipped: status.seeded || 0,
          failed: 0,
          done: true,
          cancelled: false,
          error: null,
          failedItems: [],
        });
        setFeedbackMessage(`All ${status.total} prepared editions are already seeded.`);
        setTimeout(() => setFeedbackMessage(null), 4000);
        return;
      }

      const skippedInManifest = Array.isArray(status.skipped) ? status.skipped.length : 0;
      const manifestNote = skippedInManifest > 0 ? `\n(${skippedInManifest} blank source PDF skipped automatically.)` : "";
      const confirmed = confirm(
        `Seed ${pendingItems.length} edition(s) as Published?\n${status.seeded || 0} already exist and will be skipped.${manifestNote}`,
      );
      if (!confirmed) {
        setSeedProgress(null);
        return;
      }

      let created = 0;
      let skipped = status.seeded || 0;
      let failed = 0;
      let cancelled = false;
      const failedItems: string[] = [];

      for (let i = 0; i < pendingItems.length; i++) {
        if (seedCancelRef.current) {
          cancelled = true;
          break;
        }
        const item = pendingItems[i];
        setSeedProgress({
          current: i,
          total: pendingItems.length,
          currentTitle: item.title,
          created,
          skipped,
          failed,
          done: false,
          cancelled: false,
          error: null,
          failedItems: [...failedItems],
        });

        try {
          const seedRes = await apiFetch(`${API_BASE_URL}/editorial/editions/seed-item`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug: item.slug }),
          });
          if (!seedRes.ok) {
            const errData = await seedRes.json().catch(() => ({}));
            failed += 1;
            failedItems.push(`${item.title}: ${errData.message || seedRes.statusText}`);
          } else {
            const json = await seedRes.json();
            if (json.status === "created") created += 1;
            else skipped += 1;
          }
        } catch (itemErr: any) {
          failed += 1;
          failedItems.push(`${item.title}: ${itemErr?.message || String(itemErr)}`);
        }
      }

      setSeedProgress({
        current: cancelled ? created + failed : pendingItems.length,
        total: pendingItems.length,
        currentTitle: "",
        created,
        skipped,
        failed,
        done: true,
        cancelled,
        error: null,
        failedItems,
      });

      triggerRevalidation("editions");
      fetchDashboardData("editions", 1, searchQuery);
      setFeedbackMessage(
        cancelled
          ? `Seeding paused: ${created} added, ${skipped} skipped, ${failed} failed.`
          : `Seeding complete: ${created} added, ${skipped} skipped${failed ? `, ${failed} failed` : ""}.`,
      );
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: any) {
      setSeedProgress({
        current: 0,
        total: 0,
        currentTitle: "",
        created: 0,
        skipped: 0,
        failed: 0,
        done: true,
        cancelled: false,
        error: err?.message || "Failed to seed editions.",
        failedItems: [],
      });
    } finally {
      setSeedingEditions(false);
    }
  };

  // Media Showcase State
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [mediaMeta, setMediaMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [mediaCategoryFilter, setMediaCategoryFilter] = useState("ALL");
  const [showAddMediaModal, setShowAddMediaModal] = useState(false);
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [mediaFormTitle, setMediaFormTitle] = useState("");
  const [mediaFormCategory, setMediaFormCategory] = useState("interviews");
  const [mediaFormYoutubeUrl, setMediaFormYoutubeUrl] = useState("");
  const [mediaFormDesc, setMediaFormDesc] = useState("");
  const [mediaFormPublished, setMediaFormPublished] = useState(true);
  const [mediaFormFeatured, setMediaFormFeatured] = useState(false);
  const [submittingMedia, setSubmittingMedia] = useState(false);

  const resetMediaForm = () => {
    setEditingMediaId(null);
    setMediaFormTitle("");
    setMediaFormCategory("interviews");
    setMediaFormYoutubeUrl("");
    setMediaFormDesc("");
    setMediaFormPublished(true);
    setMediaFormFeatured(false);
  };

  const handleSaveMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaFormTitle.trim() || !mediaFormYoutubeUrl.trim() || !mediaFormDesc.trim()) return;
    setSubmittingMedia(true);
    try {
      const payload = {
        title: mediaFormTitle.trim(),
        category: mediaFormCategory,
        youtubeUrl: mediaFormYoutubeUrl.trim(),
        description: mediaFormDesc.trim(),
        isPublished: mediaFormPublished,
        isFeatured: mediaFormFeatured,
      };

      const url = editingMediaId ? `${API_BASE_URL}/editorial/media/${editingMediaId}` : `${API_BASE_URL}/editorial/media`;
      const method = editingMediaId ? "PATCH" : "POST";
      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setFeedbackMessage(editingMediaId ? "Media video updated successfully!" : "Media video created successfully!");
        triggerRevalidation("media");
        setShowAddMediaModal(false);
        resetMediaForm();
        fetchDashboardData("media", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to save media video: ${errData.message || res.statusText}`);
      }
    } catch (err: any) {
      console.error("Failed to save media video", err);
      alert(`Error saving media video: ${err.message || err}`);
    } finally {
      setSubmittingMedia(false);
    }
  };

  const handleTogglePublishMedia = async (id: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/media/${id}/toggle-publish`, {
        method: "PATCH",
      });
      if (res.ok) {
        setFeedbackMessage("Media video publication status updated.");
        triggerRevalidation("media");
        fetchDashboardData("media", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to toggle publish media video", err);
    }
  };

  const handleToggleFeaturedMedia = async (id: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/media/${id}/toggle-featured`, {
        method: "PATCH",
      });
      if (res.ok) {
        setFeedbackMessage("Media video homepage featured status updated.");
        triggerRevalidation("media");
        fetchDashboardData("media", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || "Failed to toggle featured status.");
      }
    } catch (err: any) {
      console.error("Failed to toggle featured media video", err);
      alert(err.message || "Error toggling featured status.");
    }
  };

  const handleDeleteMedia = async (id: string) => {
    if (!confirm("Are you sure you want to delete this media video?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/media/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedbackMessage("Media video deleted successfully.");
        triggerRevalidation("media");
        fetchDashboardData("media", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to delete media video", err);
    }
  };

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const [editorsNoteTitle, setEditorsNoteTitle] = useState("Editor's Note");
  const [editorsNoteContent, setEditorsNoteContent] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [selectedStory, setSelectedStory] = useState<PendingStory | null>(null);
  const [activeReaderImageIndex, setActiveReaderImageIndex] = useState(0);
  const [lightboxState, setLightboxState] = useState<{
    isOpen: boolean;
    images: Array<{ src: string; alt?: string; title?: string }>;
    initialIndex: number;
    title?: string;
    subtitle?: string;
    badgeLabel?: string;
  }>({
    isOpen: false,
    images: [],
    initialIndex: 0,
    title: "",
    subtitle: "",
    badgeLabel: "Visual Arts",
  });
  const [rejectingStory, setRejectingStory] = useState<PendingStory | null>(null);
  const [rejectionNote, setRejectionNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setActiveReaderImageIndex(0);
  }, [selectedStory?.id]);

  const checkAuthAndFetchData = async (initial = false) => {
    if (initial && !user) {
      setAuthChecking(true);
    }
    try {
      const res = await apiFetch(`${API_BASE_URL}/users/me`);
      if (res.ok) {
        const uData = await res.json();
        setUser(uData);
        localStorage.setItem("akam_user", JSON.stringify(uData));
        window.dispatchEvent(new Event("akam_user_updated"));

        if (["EDITOR", "ADMIN", "MODERATOR"].includes(uData.role)) {
          fetchAllPlatformCategories();
          fetchPendingReportsCount();
          let effectiveTab = activeTabRef.current;
          if (uData.role === "MODERATOR" && !["reports", "communities"].includes(effectiveTab)) {
            effectiveTab = "reports";
            setActiveTab("reports");
            router.replace("/editorial?tab=reports&page=1", { scroll: false });
          }
          await fetchDashboardData(effectiveTab, currentPageRef.current, searchQuery);
        }
      } else {
        setUser(null);
      }
    } catch (e) {
      console.error("Auth check error", e);
      setUser(null);
    } finally {
      setAuthChecking(false);
    }
  };

  const fetchPendingReportsCount = async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/reports/pending-count`);
      if (res.ok) {
        const json = await res.json();
        setPendingReportsCount(typeof json.count === "number" ? json.count : 0);
      }
    } catch (e) {
      console.error("Error fetching pending reports count", e);
    }
  };

  const fetchAllPlatformCategories = async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/categories?limit=100`);
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : json.data || [];
        setAllPlatformCategories(list);
      }
    } catch (e) {
      console.error("Error loading categories", e);
    }
  };

  const fetchEmagazineCounts = async () => {
    try {
      const [pendingRes, publishedRes] = await Promise.all([
        apiFetch(`${API_BASE_URL}/stories?status=APPROVED_EMAGAZINE&limit=1`),
        apiFetch(`${API_BASE_URL}/stories?status=PUBLISHED_EMAGAZINE&limit=1`),
      ]);
      if (pendingRes.ok) {
        const pJson = await pendingRes.json();
        setEmagazinePendingCount(pJson?.meta?.total ?? 0);
      }
      if (publishedRes.ok) {
        const pubJson = await publishedRes.json();
        setEmagazinePublishedCount(pubJson?.meta?.total ?? 0);
      }
    } catch (e) {
      console.error("Error fetching emagazine counts", e);
    }
  };

  const fetchDashboardData = async (
    tab: TabType = activeTab,
    page: number = currentPage,
    query: string = searchQuery,
    emSubTab: "PENDING" | "PUBLISHED" = emagazineSubTab,
    mediaCat: string = mediaCategoryFilter,
  ) => {
    setLoading(true);
    try {
      if (tab === "queue") {
        const qSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const qRes = await apiFetch(`${API_BASE_URL}/stories/queue/pending?page=${page}&limit=10${qSearch}`);
        if (qRes.ok) {
          const json = await qRes.json();
          if (json.data) {
            setPendingStories(json.data);
            setQueueMeta(json.meta);
          } else {
            setPendingStories(json);
          }
        }
      } else if (tab === "emagazine") {
        const emStatus = emSubTab === "PUBLISHED" ? "PUBLISHED_EMAGAZINE" : "APPROVED_EMAGAZINE";
        const emSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const emRes = await apiFetch(`${API_BASE_URL}/stories?status=${emStatus}&page=${page}&limit=10${emSearch}`);
        if (emRes.ok) {
          const json = await emRes.json();
          if (json.data) {
            setEmagazineStories(json.data);
            setEmagazineMeta(json.meta);
            if (emSubTab === "PUBLISHED") {
              setEmagazinePublishedCount(json.meta?.total ?? 0);
            } else {
              setEmagazinePendingCount(json.meta?.total ?? 0);
            }
          } else {
            setEmagazineStories(Array.isArray(json) ? json : []);
          }
        } else {
          setEmagazineStories([]);
          setEmagazineMeta({ total: 0, page: 1, limit: 10, totalPages: 1 });
        }
        fetchEmagazineCounts();
      } else if (tab === "reports") {
        const rStatus = reportStatusFilter !== "ALL" ? `&status=${reportStatusFilter}` : "";
        const rType = reportTypeFilter !== "ALL" ? `&type=${reportTypeFilter}` : "";
        const rSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const rRes = await apiFetch(`${API_BASE_URL}/editorial/reports?page=${page}&limit=10${rStatus}${rType}${rSearch}`);
        if (rRes.ok) {
          const json = await rRes.json();
          if (json.data) {
            setReportsList(json.data);
            setReportsMeta(json.meta);
          } else {
            setReportsList(Array.isArray(json) ? json : []);
          }
          fetchPendingReportsCount();
        }
      } else if (tab === "inquiries") {
        const iStatus = inquiryStatusFilter !== "ALL" ? `&status=${inquiryStatusFilter}` : "";
        const iSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const iRes = await apiFetch(`${API_BASE_URL}/editorial/contact-inquiries?page=${page}&limit=10${iStatus}${iSearch}`);
        if (iRes.ok) {
          const json = await iRes.json();
          if (json.data) {
            setInquiriesList(json.data);
            setInquiriesMeta(json.meta);
            if (json.data.length > 0) {
              setSelectedInquiry(json.data[0]);
            } else {
              setSelectedInquiry(null);
            }
          } else {
            const list = Array.isArray(json) ? json : [];
            setInquiriesList(list);
            setSelectedInquiry(list[0] || null);
          }
        }
      } else if (tab === "catalog") {
        const cStatus = catalogStatusFilter === "APPROVED" ? "APPROVED" : catalogStatusFilter === "UNPUBLISHED" ? "UNPUBLISHED" : "CATALOG";
        const cType = catalogTypeFilter !== "ALL" ? `&submissionType=${catalogTypeFilter}` : "";
        const cCat = catalogCategoryFilter !== "ALL" ? `&category=${encodeURIComponent(catalogCategoryFilter)}` : "";
        const cSort = catalogSortBy !== "newest" ? `&sortBy=${catalogSortBy}` : "";
        const cSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const cRes = await apiFetch(`${API_BASE_URL}/stories?status=${cStatus}&page=${page}&limit=12${cType}${cCat}${cSort}${cSearch}`);
        if (cRes.ok) {
          const json = await cRes.json();
          if (json.data) {
            setAllStories(json.data);
            setCatalogMeta(json.meta || { total: json.data.length, page: 1, limit: 12, totalPages: 1 });
          } else {
            setAllStories(Array.isArray(json) ? json : []);
          }
        }
        fetchCatalogCounts();
      } else if (tab === "authors") {
        const aSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const aSort = authorSortField ? `&sortBy=${authorSortField}&sortOrder=${authorSortOrder}` : "";
        const uRes = await apiFetch(`${API_BASE_URL}/users?page=${page}&limit=10${aSearch}${aSort}`);
        if (uRes.ok) {
          const json = await uRes.json();
          if (json.data) {
            setAllUsers(json.data);
            setAuthorsMeta(json.meta);
          } else {
            setAllUsers(json);
          }
        }
      } else if (tab === "categories") {
        const catSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const catRes = await apiFetch(`${API_BASE_URL}/categories?page=${page}&limit=12${catSearch}`);
        if (catRes.ok) {
          const json = await catRes.json();
          if (json.data) {
            setCategoriesList(json.data);
            setCategoriesMeta(json.meta);
          } else {
            setCategoriesList(json);
          }
        }
      } else if (tab === "notifications" || tab === "logs") {
        const auditCategoryQuery = auditCategoryFilter && auditCategoryFilter !== "ALL" ? `&category=${auditCategoryFilter}` : "";
        const queryText = query || auditSearchQuery;
        const auditSearchQueryParam = queryText ? `&search=${encodeURIComponent(queryText)}` : "";
        const auditRes = await apiFetch(`${API_BASE_URL}/notifications/audit-logs?page=${page}&limit=15${auditCategoryQuery}${auditSearchQueryParam}`);
        if (auditRes.ok) {
          const json = await auditRes.json();
          setNotificationsList(json.data || []);
          if (json.meta) setAuditLogsMeta(json.meta);
          if (json.stats) setAuditLogsStats(json.stats);
        } else {
          const nRes = await apiFetch(`${API_BASE_URL}/notifications?page=${page}&limit=15`);
          if (nRes.ok) {
            const json = await nRes.json();
            const list = Array.isArray(json) ? json : json.data || [];
            setNotificationsList(list);
            if (json.meta) setAuditLogsMeta(json.meta);
          }
        }
      } else if (tab === "settings" || tab === "editors-note") {
        const noteRes = await apiFetch(`${API_BASE_URL}/settings/editors-note`);
        if (noteRes.ok) {
          const json = await noteRes.json();
          setEditorsNoteTitle(json.title || "Editor's Note");
          setEditorsNoteContent(json.note || "");
        }
      } else if (tab === "communities") {
        const [crRes, cRes] = await Promise.all([
          apiFetch(`${API_BASE_URL}/editorial/community/reports?page=${page}&limit=10`),
          apiFetch(`${API_BASE_URL}/communities?all=true`),
        ]);
        if (crRes.ok) {
          const json = await crRes.json();
          setCommReportsList(json.data || []);
          if (json.meta) setCommReportsMeta(json.meta);
        }
        if (cRes.ok) {
          const json = await cRes.json();
          setCommunitiesList(Array.isArray(json) ? json : []);
        }
      } else if (tab === "events") {
        const eType = eventFilterType && eventFilterType !== "ALL" ? `&type=${eventFilterType}` : "";
        const eSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const evRes = await apiFetch(`${API_BASE_URL}/editorial/events?page=${page}&limit=10${eType}${eSearch}`);
        if (evRes.ok) {
          const json = await evRes.json();
          if (json.data) {
            setEventsList(json.data);
            if (json.meta) setEventsMeta(json.meta);
          } else {
            setEventsList(Array.isArray(json) ? json : []);
          }
        }
      } else if (tab === "books") {
        const bSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const bkRes = await apiFetch(`${API_BASE_URL}/editorial/books?page=${page}&limit=10${bSearch}`);
        if (bkRes.ok) {
          const json = await bkRes.json();
          if (json.data) {
            setBooksList(json.data);
            if (json.meta) setBooksMeta(json.meta);
          } else {
            setBooksList(Array.isArray(json) ? json : []);
          }
        }
      } else if (tab === "editions") {
        const eSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const edRes = await apiFetch(`${API_BASE_URL}/editorial/editions?page=${page}&limit=12${eSearch}`);
        if (edRes.ok) {
          const json = await edRes.json();
          if (json.data) {
            setEditionsList(json.data);
            if (json.meta) setEditionsMeta(json.meta);
          } else {
            setEditionsList(Array.isArray(json) ? json : []);
          }
        }
      } else if (tab === "media") {
        const mSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const mCat = mediaCat && mediaCat !== "ALL" ? `&category=${encodeURIComponent(mediaCat)}` : "";
        const mRes = await apiFetch(`${API_BASE_URL}/editorial/media?page=${page}&limit=9${mSearch}${mCat}`);
        if (mRes.ok) {
          const json = await mRes.json();
          if (json.data) {
            setMediaList(json.data);
            if (json.meta) setMediaMeta(json.meta);
          } else {
            setMediaList(Array.isArray(json) ? json : []);
          }
        }
      } else if (tab === "reviews") {
        const rSearch = query ? `&search=${encodeURIComponent(query)}` : "";
        const revRes = await apiFetch(`${API_BASE_URL}/editorial/reviews?page=${page}&limit=10${rSearch}`);
        if (revRes.ok) {
          const json = await revRes.json();
          if (json.data) {
            setReviewsList(json.data);
            if (json.meta) setReviewsMeta(json.meta);
          } else {
            setReviewsList(Array.isArray(json) ? json : []);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load section data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReviewImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch(`${API_BASE_URL}/uploads/review-image`, { method: "POST", body: formData });
      if (res.ok) {
        const json = await res.json();
        setReviewFormImage(json.url);
      } else {
        alert("Failed to upload reviewer photo.");
      }
    } catch (err) {
      console.error("Error uploading review image", err);
      alert("Error uploading reviewer photo.");
    } finally {
      setUploadingReviewImage(false);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewFormName.trim() || !reviewFormQuote.trim()) return;
    setSubmittingReview(true);
    try {
      const payload: any = {
        name: reviewFormName.trim(),
        role: reviewFormRole.trim() || undefined,
        quote: reviewFormQuote.trim(),
        isPublished: reviewFormPublished,
      };
      if (reviewFormImage.trim()) payload.image = reviewFormImage.trim();

      const url = editingReviewId
        ? `${API_BASE_URL}/editorial/reviews/${editingReviewId}`
        : `${API_BASE_URL}/editorial/reviews`;
      const method = editingReviewId ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setFeedbackMessage(editingReviewId ? "Review updated successfully!" : "Review created successfully!");
        triggerRevalidation("reviews");
        setShowAddReviewModal(false);
        resetReviewForm();
        fetchDashboardData("reviews", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to save review: ${errData.message || res.statusText}`);
      }
    } catch (err: any) {
      console.error("Failed to save review", err);
      alert(`Error saving review: ${err.message || err}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleTogglePublishReview = async (id: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/reviews/${id}/toggle-publish`, { method: "PATCH" });
      if (res.ok) {
        setFeedbackMessage("Review publication status updated.");
        triggerRevalidation("reviews");
        fetchDashboardData("reviews", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to toggle publish review", err);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!confirm("Are you sure you want to delete this reader review/testimonial?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/reviews/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFeedbackMessage("Review deleted successfully.");
        triggerRevalidation("reviews");
        fetchDashboardData("reviews", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error("Failed to delete review", err);
    }
  };

  const handleViewRegistrations = async (eventItem: any) => {
    setSelectedEventForReg(eventItem);
    setShowRegistrationsModal(true);
    setLoadingRegistrations(true);
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/events/${eventItem.id}/registrations`);
      if (res.ok) {
        const json = await res.json();
        setRegistrationsList(json.registrations || []);
      }
    } catch (err) {
      console.error("Error fetching registrations", err);
    } finally {
      setLoadingRegistrations(false);
    }
  };

  const computeEventDateStrings = (startDateStr: string, endDateStr: string) => {
    if (!startDateStr) {
      setEventFormDay("");
      setEventFormMonthYear("");
      return;
    }
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const [sy, sm, sd] = startDateStr.split("-").map(Number);
    const startObj = new Date(sy, sm - 1, sd);
    if (isNaN(startObj.getTime())) return;

    const sDay = String(startObj.getDate()).padStart(2, "0");
    const sMonth = monthNames[startObj.getMonth()];
    const sYear = startObj.getFullYear();

    if (!endDateStr || endDateStr === startDateStr) {
      setEventFormDay(sDay);
      setEventFormMonthYear(`${sMonth} ${sYear}`);
      return;
    }

    const [ey, em, ed] = endDateStr.split("-").map(Number);
    const endObj = new Date(ey, em - 1, ed);
    if (isNaN(endObj.getTime()) || endObj < startObj) {
      setEventFormDay(sDay);
      setEventFormMonthYear(`${sMonth} ${sYear}`);
      return;
    }

    const eDay = String(endObj.getDate()).padStart(2, "0");
    const eMonth = monthNames[endObj.getMonth()];
    const eYear = endObj.getFullYear();

    if (sm === em && sy === ey) {
      setEventFormDay(`${sDay} – ${eDay}`);
      setEventFormMonthYear(`${sMonth} ${sYear}`);
    } else if (sy === ey) {
      setEventFormDay(`${sDay} ${sMonth} – ${eDay} ${eMonth}`);
      setEventFormMonthYear(`${sYear}`);
    } else {
      setEventFormDay(`${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`);
      setEventFormMonthYear("");
    }
  };

  // Event Handlers
  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventFormTitle.trim() || !eventFormDesc.trim()) return;

    if (!eventStartDate && !eventFormDay.trim()) {
      alert("Start Date is required for the event.");
      return;
    }

    if (eventFormType === "PAST_ARCHIVE") {
      if (pastArchiveMediaType === "VIDEO") {
        if (!eventFormVideoUrl.trim()) {
          alert("YouTube URL is required when choosing YouTube Video format for Past Archive.");
          return;
        }
      } else {
        if (!eventFormImage.trim() && eventFormImages.length === 0) {
          alert("At least one image is required for Past Archive Photo Gallery.");
          return;
        }
      }
    } else if (eventFormType === "WORKSHOP" && !eventFormImage.trim() && eventFormImages.length === 0) {
      alert("Cover image is required for Workshop events.");
      return;
    }

    if (eventFormIsPaid) {
      const parsedPrice = parseFloat(eventFormPrice);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        alert("Please enter a valid registration price (minimum ₹1) for paid events.");
        return;
      }
    }

    setSubmittingEvent(true);
    try {
      let finalDay = eventFormDay.trim();
      let finalMonthYear = eventFormMonthYear.trim();

      if (eventStartDate) {
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const [sy, sm, sd] = eventStartDate.split("-").map(Number);
        const startObj = new Date(sy, sm - 1, sd);
        if (!isNaN(startObj.getTime())) {
          const sDay = String(startObj.getDate()).padStart(2, "0");
          const sMonth = monthNames[startObj.getMonth()];
          const sYear = startObj.getFullYear();

          if (!eventEndDate || eventEndDate === eventStartDate) {
            finalDay = sDay;
            finalMonthYear = `${sMonth} ${sYear}`;
          } else {
            const [ey, em, ed] = eventEndDate.split("-").map(Number);
            const endObj = new Date(ey, em - 1, ed);
            if (!isNaN(endObj.getTime()) && endObj >= startObj) {
              const eDay = String(endObj.getDate()).padStart(2, "0");
              const eMonth = monthNames[endObj.getMonth()];
              const eYear = endObj.getFullYear();
              if (sm === em && sy === ey) {
                finalDay = `${sDay} – ${eDay}`;
                finalMonthYear = `${sMonth} ${sYear}`;
              } else if (sy === ey) {
                finalDay = `${sDay} ${sMonth} – ${eDay} ${eMonth}`;
                finalMonthYear = `${sYear}`;
              } else {
                finalDay = `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`;
                finalMonthYear = "";
              }
            } else {
              finalDay = sDay;
              finalMonthYear = `${sMonth} ${sYear}`;
            }
          }
        }
      }

      const isPastArchiveVideo = eventFormType === "PAST_ARCHIVE" && pastArchiveMediaType === "VIDEO";
      const imagesList = eventFormType === "PAST_ARCHIVE"
        ? (isPastArchiveVideo ? [] : (eventFormImages.length > 0 ? eventFormImages : (eventFormImage.trim() ? [eventFormImage.trim()] : [])))
        : (eventFormImage.trim() ? [eventFormImage.trim()] : []);
      const payload = {
        type: eventFormType,
        title: eventFormTitle.trim(),
        description: eventFormDesc.trim(),
        location: eventFormLoc.trim(),
        time: eventFormTime.trim() || undefined,
        day: finalDay || undefined,
        monthYear: finalMonthYear || undefined,
        eventDate: eventStartDate ? new Date(eventStartDate).toISOString() : undefined,
        imageSrc: isPastArchiveVideo
          ? (eventFormImage.trim() || undefined)
          : (eventFormImage.trim() || imagesList[0] || undefined),
        images: imagesList,
        videoUrl: isPastArchiveVideo ? (eventFormVideoUrl.trim() || null) : null,
        registerHref: eventFormRegisterHref.trim() || undefined,
        isPublished: eventFormPublished,
        isPaid: eventFormIsPaid,
        price: eventFormIsPaid ? (parseFloat(eventFormPrice) || 0) : 0,
      };

      const url = editingEventId ? `${API_BASE_URL}/editorial/events/${editingEventId}` : `${API_BASE_URL}/editorial/events`;
      const method = editingEventId ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setFeedbackMessage(editingEventId ? "Event updated successfully!" : "Event created successfully!");
        triggerRevalidation("events");
        setShowAddEventModal(false);
        resetEventForm();
        fetchDashboardData("events");
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errJson = await res.json().catch(() => ({}));
        alert(`Failed to save event: ${errJson.message || res.statusText}`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Error saving event: ${err?.message || err}`);
    } finally {
      setSubmittingEvent(false);
    }
  };

  const handleTogglePublishEvent = async (eventId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/events/${eventId}/toggle-publish`, {
        method: "PATCH",
      });
      if (res.ok) {
        setFeedbackMessage("Event publishing status updated.");
        triggerRevalidation("events");
        fetchDashboardData("events");
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteEvent = async (eventId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete event "${title}"?`)) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/events/${eventId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedbackMessage(`Event "${title}" deleted.`);
        triggerRevalidation("events");
        fetchDashboardData("events");
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenArchiveModal = (eventItem: any) => {
    setSelectedEventForArchive(eventItem);
    setArchiveImage(eventItem.imageSrc || "");
    const initialImages = Array.isArray(eventItem.images) && eventItem.images.length > 0
      ? eventItem.images
      : (eventItem.imageSrc ? [eventItem.imageSrc] : []);
    setArchiveImages(initialImages);
    setArchiveVideoUrl(eventItem.videoUrl || "");
    setArchiveMediaType(eventItem.videoUrl && eventItem.videoUrl.trim() ? "VIDEO" : "IMAGES");
    setShowArchiveModal(true);
  };

  const handleArchiveImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingArchiveImage(true);
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);

        const res = await apiFetch(`${API_BASE_URL}/uploads/image`, {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const json = await res.json();
          if (json.url) {
            uploadedUrls.push(json.url);
          }
        }
      }

      if (uploadedUrls.length > 0) {
        if (archiveMediaType === "VIDEO") {
          setArchiveImage(uploadedUrls[0]);
          setArchiveImages([]);
        } else {
          setArchiveImages((prev) => [...prev, ...uploadedUrls]);
          if (!archiveImage) {
            setArchiveImage(uploadedUrls[0]);
          }
        }
      } else {
        alert("Failed to upload image(s). Please try again.");
      }
    } catch (err) {
      console.error("Error uploading archive image", err);
      alert("Error uploading image(s).");
    } finally {
      setUploadingArchiveImage(false);
      e.target.value = "";
    }
  };

  const handleConfirmArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventForArchive) return;

    const isVideoMode = archiveMediaType === "VIDEO";
    if (isVideoMode) {
      if (!archiveVideoUrl.trim()) {
        alert("YouTube URL is required when selecting YouTube Video format.");
        return;
      }
    } else {
      const imagesList = archiveImages.length > 0 ? archiveImages : (archiveImage.trim() ? [archiveImage.trim()] : []);
      const coverImage = archiveImage.trim() || (imagesList.length > 0 ? imagesList[0] : "");
      if (!coverImage) {
        alert("At least one image is required to move an event to Past Archive Photo Gallery.");
        return;
      }
    }

    setArchivingEvent(true);
    try {
      const imagesList = isVideoMode
        ? []
        : (archiveImages.length > 0 ? archiveImages : (archiveImage.trim() ? [archiveImage.trim()] : []));
      const coverImage = isVideoMode
        ? (archiveImage.trim() || undefined)
        : (archiveImage.trim() || (imagesList.length > 0 ? imagesList[0] : undefined));

      const res = await apiFetch(`${API_BASE_URL}/editorial/events/${selectedEventForArchive.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "PAST_ARCHIVE",
          imageSrc: coverImage,
          images: imagesList,
          videoUrl: isVideoMode ? (archiveVideoUrl.trim() || null) : null,
        }),
      });

      if (res.ok) {
        setFeedbackMessage(`Event "${selectedEventForArchive.title}" moved to Past Event Archive.`);
        setShowArchiveModal(false);
        setSelectedEventForArchive(null);
        setArchiveImage("");
        setArchiveImages([]);
        setArchiveVideoUrl("");
        fetchDashboardData("events", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errJson = await res.json().catch(() => ({}));
        alert(`Failed to archive event: ${errJson.message || res.statusText}`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Error moving event to archive: ${err?.message || err}`);
    } finally {
      setArchivingEvent(false);
    }
  };

  const handleEventImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingEventImage(true);
    const newUrls: string[] = [];

    try {
      const isPastArchive = eventFormType === "PAST_ARCHIVE";
      const filesToUpload = isPastArchive ? Array.from(files) : [files[0]];

      for (let i = 0; i < filesToUpload.length; i++) {
        const formData = new FormData();
        formData.append("file", filesToUpload[i]);

        const res = await apiFetch(`${API_BASE_URL}/uploads/image`, {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const json = await res.json();
          if (json.url) newUrls.push(json.url);
        }
      }

      if (newUrls.length > 0) {
        if (isPastArchive) {
          setEventFormImages((prev) => [...prev, ...newUrls]);
          if (!eventFormImage) setEventFormImage(newUrls[0]);
        } else {
          setEventFormImage(newUrls[0]);
          setEventFormImages([newUrls[0]]);
        }
      }
    } catch (err) {
      console.error("Error uploading image", err);
      alert("Error uploading image.");
    } finally {
      setUploadingEventImage(false);
      e.target.value = "";
    }
  };

  const resetEventForm = () => {
    setEditingEventId(null);
    setEventFormType("READING_SESSION");
    setEventFormTitle("");
    setEventFormDesc("");
    setEventFormLoc("");
    setEventFormTime("");
    setEventFormDay("");
    setEventFormMonthYear("");
    setEventStartDate("");
    setEventEndDate("");
    setEventFormImage("");
    setEventFormImages([]);
    setEventFormRegisterHref("");
    setEventFormVideoUrl("");
    setPastArchiveMediaType("IMAGES");
    setEventFormPublished(true);
    setEventFormIsPaid(false);
    setEventFormPrice("");
  };

  const handleUpdateCommReportStatus = async (reportId: string, status: "ACTIONED" | "DISMISSED") => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setFeedbackMessage(`Community report marked as ${status.toLowerCase()}.`);
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLockPost = async (postId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/posts/${postId}/lock`, { method: "PATCH" });
      if (res.ok) {
        const json = await res.json();
        setFeedbackMessage(json.isLocked ? "Post thread locked." : "Post thread unlocked.");
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePinPost = async (postId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/posts/${postId}/pin`, { method: "PATCH" });
      if (res.ok) {
        const json = await res.json();
        setFeedbackMessage(json.isPinned ? "Post pinned to community feed top." : "Post unpinned.");
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveCommPost = async (postId: string) => {
    if (!confirm("Are you sure you want to remove this community post?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/posts/${postId}/remove`, { method: "PATCH" });
      if (res.ok) {
        setFeedbackMessage("Community post removed.");
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveCommComment = async (commentId: string) => {
    if (!confirm("Are you sure you want to soft-remove this comment? Its body will be redacted while preserving reply threads.")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/comments/${commentId}/remove`, { method: "PATCH" });
      if (res.ok) {
        setFeedbackMessage("Community comment soft-removed.");
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenAddCommunity = () => {
    setEditingCommSlug(null);
    setNewCommName("");
    setNewCommSlug("");
    setNewCommDesc("");
    setNewCommColor("#21B573");
    setNewCommIsActive(true);
    setShowAddCommModal(true);
  };

  const fetchCommunityMembers = async (slug: string, page = 1, search = "") => {
    setCommMembersLoading(true);
    setCommMembersError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) qs.set("search", search.trim());
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/${encodeURIComponent(slug)}/members?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to load members");
      setCommMembers(Array.isArray(json.data) ? json.data : []);
      if (json.meta) setCommMembersMeta(json.meta);
    } catch (err: any) {
      setCommMembers([]);
      setCommMembersError(err.message || "Failed to load community members");
    } finally {
      setCommMembersLoading(false);
    }
  };

  const handleOpenCommunityMembers = (comm: any) => {
    setMembersModalComm(comm);
    setCommMembers([]);
    setCommMembersSearch("");
    setCommMembersMeta({ total: comm.memberCount || 0, page: 1, limit: 20, totalPages: 1 });
    fetchCommunityMembers(comm.slug, 1, "");
  };

  const handleRemoveCommunityMember = async (member: any) => {
    if (!membersModalComm) return;
    if (!window.confirm(`Remove "${member.name || member.email}" from "${membersModalComm.name}"?`)) return;
    setCommMemberActionId(member.userId);
    try {
      const res = await apiFetch(
        `${API_BASE_URL}/editorial/community/${encodeURIComponent(membersModalComm.slug)}/members/${encodeURIComponent(member.userId)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to remove member");
      setCommMembers((prev) => prev.filter((m) => m.userId !== member.userId));
      const newCount = typeof json.memberCount === "number" ? json.memberCount : Math.max(0, commMembersMeta.total - 1);
      setCommMembersMeta((prev) => ({ ...prev, total: newCount }));
      setCommunitiesList((prev) =>
        prev.map((c) => (c.slug === membersModalComm.slug ? { ...c, memberCount: newCount } : c))
      );
      setFeedbackMessage(`Removed "${member.name || member.email}" from ${membersModalComm.name}.`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || "Failed to remove member");
    } finally {
      setCommMemberActionId(null);
    }
  };

  const handleExportCommunityMembers = async () => {
    if (!membersModalComm) return;
    setCommMembersExporting(true);
    try {
      const res = await apiFetch(
        `${API_BASE_URL}/editorial/community/${encodeURIComponent(membersModalComm.slug)}/members/export`
      );
      if (!res.ok) throw new Error("Failed to export members CSV");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${membersModalComm.slug}-members.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || "Failed to export CSV");
    } finally {
      setCommMembersExporting(false);
    }
  };

  const handleToggleCommunityActive = async (comm: any) => {
    setCommTogglingSlug(comm.slug);
    try {
      const nextActive = comm.isActive === false;
      const res = await apiFetch(`${API_BASE_URL}/communities/${encodeURIComponent(comm.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to update community status");
      }
      setCommunitiesList((prev) =>
        prev.map((c) => (c.slug === comm.slug ? { ...c, isActive: nextActive } : c))
      );
      triggerRevalidation("categories");
      setFeedbackMessage(`Community "${comm.name}" is now ${nextActive ? "Active" : "Inactive"}.`);
      setTimeout(() => setFeedbackMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || "Failed to toggle community status");
    } finally {
      setCommTogglingSlug(null);
    }
  };

  const fetchCommunityPosts = async (slug: string, page = 1, status = "ALL", search = "") => {
    setCommPostsLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "15", status });
      if (search.trim()) qs.set("search", search.trim());
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/${encodeURIComponent(slug)}/posts?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to load posts");
      setCommPosts(Array.isArray(json.data) ? json.data : []);
      if (json.meta) setCommPostsMeta(json.meta);
    } catch (err: any) {
      setCommPosts([]);
      alert(err.message || "Failed to load community posts");
    } finally {
      setCommPostsLoading(false);
    }
  };

  const handleOpenCommunityPosts = (comm: any) => {
    setPostsModalComm(comm);
    setCommPosts([]);
    setCommPostsStatus("ALL");
    setCommPostsSearch("");
    setCommPostsMeta({ total: comm.postCount || 0, page: 1, limit: 15, totalPages: 1 });
    fetchCommunityPosts(comm.slug, 1, "ALL", "");
  };

  const handleCommunityPostModeration = async (post: any, action: "pin" | "lock" | "remove") => {
    if (!postsModalComm) return;
    if (action === "remove" && !window.confirm(`Remove post "${post.title}" from ${postsModalComm.name}?`)) return;
    setCommPostActionId(post.id);
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/community/posts/${encodeURIComponent(post.id)}/${action}`, {
        method: "PATCH",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || `Failed to ${action} post`);
      setCommPosts((prev) =>
        prev.map((item) => {
          if (item.id !== post.id) return item;
          if (action === "pin") return { ...item, isPinned: json.isPinned };
          if (action === "lock") return { ...item, isLocked: json.isLocked };
          return { ...item, status: "REMOVED" };
        })
      );
      if (action === "remove") {
        setCommunitiesList((prev) =>
          prev.map((c) =>
            c.slug === postsModalComm.slug
              ? { ...c, postCount: Math.max(0, (c.postCount || 0) - 1), removedPostCount: (c.removedPostCount || 0) + 1 }
              : c
          )
        );
      }
      setFeedbackMessage(
        action === "pin"
          ? `Post ${json.isPinned ? "pinned" : "unpinned"}.`
          : action === "lock"
          ? `Post ${json.isLocked ? "locked" : "unlocked"}.`
          : "Post removed from community feed."
      );
      setTimeout(() => setFeedbackMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || `Failed to ${action} post`);
    } finally {
      setCommPostActionId(null);
    }
  };

  const handleOpenEditCommunity = (comm: any) => {
    setEditingCommSlug(comm.slug);
    setNewCommName(comm.name || "");
    setNewCommSlug(comm.slug || "");
    setNewCommDesc(comm.description || "");
    setNewCommColor(comm.color || "#21B573");
    setNewCommIsActive(comm.isActive !== false);
    setShowAddCommModal(true);
  };

  const handleSaveCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommName.trim()) return;

    const slug = newCommSlug.trim() || newCommName.toLowerCase().trim().split(/\s+/).join("-");

    setCreatingComm(true);
    try {
      const isEdit = !!editingCommSlug;
      const url = isEdit
        ? `${API_BASE_URL}/communities/${editingCommSlug}`
        : `${API_BASE_URL}/communities`;
      const method = isEdit ? "PATCH" : "POST";

      const payload: any = {
        name: newCommName.trim(),
        description: newCommDesc.trim() || undefined,
        color: newCommColor,
        isActive: newCommIsActive,
      };

      if (!isEdit || slug !== editingCommSlug) {
        payload.slug = slug;
      }

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setFeedbackMessage(
          isEdit
            ? `Community '${newCommName}' updated successfully!`
            : `Community '${newCommName}' created successfully!`
        );
        triggerRevalidation("categories");
        setShowAddCommModal(false);
        setEditingCommSlug(null);
        setNewCommName("");
        setNewCommSlug("");
        setNewCommDesc("");
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.message || (isEdit ? "Failed to update community" : "Failed to create community"));
      }
    } catch (err) {
      console.error(err);
      alert("Error saving community");
    } finally {
      setCreatingComm(false);
    }
  };

  const handleDeleteCommunity = async (slug: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete community ${name}? All posts in this community will also be removed.`)) return;

    try {
      const res = await apiFetch(`${API_BASE_URL}/communities/${slug}`, { method: "DELETE" });
      if (res.ok) {
        setFeedbackMessage(`Community '${name}' deleted.`);
        triggerRevalidation("categories");
        fetchDashboardData("communities", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.message || "Failed to delete community");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting community");
    }
  };

  const convertHtmlToMarkdown = (htmlStr: string): string => {
    if (!htmlStr) return "";
    let result = htmlStr;

    result = result.replace(/&nbsp;/gi, " ");
    result = result.replace(/&#160;/gi, " ");

    result = result.replace(/<div contenteditable="false".*?<img src="(.*?)".*?<\/div>/gi, "\n\n![Inline Image]($1)\n\n");
    result = result.replace(/<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi, "\n\n![Inline Image]($1)\n\n");

    result = result.replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi, "[$2]($1)");

    result = result.replace(/<b>(.*?)<\/b>/gi, "**$1**");
    result = result.replace(/<strong>(.*?)<\/strong>/gi, "**$1**");
    result = result.replace(/<i>(.*?)<\/i>/gi, "*$1*");
    result = result.replace(/<em>(.*?)<\/em>/gi, "*$1*");
    result = result.replace(/<u>(.*?)<\/u>/gi, "<u>$1</u>");
    result = result.replace(/<s>(.*?)<\/s>/gi, "~~$1~~");
    result = result.replace(/<strike>(.*?)<\/strike>/gi, "~~$1~~");

    result = result.replace(/<h2[^>]*>(.*?)<\/h2>/gi, "\n\n## $1\n\n");
    result = result.replace(/<h3[^>]*>(.*?)<\/h3>/gi, "\n\n### $1\n\n");

    result = result.replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gi, "\n\n> $1\n\n");

    result = result.replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n");
    result = result.replace(/<\/?ul[^>]*>/gi, "\n\n");
    result = result.replace(/<\/?ol[^>]*>/gi, "\n\n");

    result = result.replace(/<p[^>]*><br\s*\/?>\s*<\/p>/gi, "§BLANK§");
    result = result.replace(/<div[^>]*aria-hidden[^>]*><\/div>/gi, "§BLANK§");
    result = result.replace(/<p[^>]*>\s*<\/p>/gi, "§BLANK§");

    result = result.replace(/<\/p>\s*<p[^>]*>/gi, "\n\n");
    result = result.replace(/<p[^>]*>/gi, "");
    result = result.replace(/<\/p>/gi, "\n\n");
    result = result.replace(/<br\s*\/?>/gi, "\n");
    result = result.replace(/<div[^>]*>/gi, "\n\n").replace(/<\/div>/gi, "");

    result = result.replace(/§BLANK§/g, "\n");
    result = result.replace(/<(?!u|\/u)[^>]+>/gi, "");

    // Clean up spaces INSIDE bold/italic tags without stripping preceding or following newlines
    result = result.replace(/\*\*([^\S\r\n]+)(.*?)\*\*/g, "**$2**");
    result = result.replace(/\*\*(.*?)([^\S\r\n]+)\*\*/g, "**$1**");
    result = result.replace(/\*([^\S\r\n]+)(.*?)\*/g, "*$2*");
    result = result.replace(/\*(.*?)([^\S\r\n]+)\*/g, "*$1*");

    result = result.replace(/\r\n/g, "\n");
    result = result.replace(/\n{9,}/g, "\n\n\n\n\n\n\n\n");

    return result.trim();
  };



  const handleAuthorEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const editor = authorEditorRef.current;
      if (!editor) return;

      document.execCommand("defaultParagraphSeparator", false, "p");

      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        let node: Node | null = range.startContainer;

        while (node && node !== editor) {
          if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === "DIV") {
            document.execCommand("formatBlock", false, "p");
            break;
          }
          node = node.parentNode;
        }

        if (range.startContainer === editor || range.startContainer.parentNode === editor) {
          document.execCommand("formatBlock", false, "p");
        }
      }

      document.execCommand("insertParagraph", false);
      if (editor) {
        setStoryStudioContent(editor.innerHTML);
      }
      setTimeout(updateActiveFormats, 10);
    }
  };

  const executeAuthorCommand = (command: string, value: string | undefined = undefined) => {
    if (!authorEditorRef.current) return;
    authorEditorRef.current.focus();
    document.execCommand(command, false, value);
    setStoryStudioContent(authorEditorRef.current.innerHTML);
    setTimeout(updateActiveFormats, 10);
  };

  useEffect(() => {
    if (authorStoryStudioOpen && authorEditorRef.current) {
      authorEditorRef.current.innerHTML = storyStudioContent;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorStoryStudioOpen]);

  const handleOpenEditCatalogWork = async (storyItem: any) => {
    setLoadingEditStoryId(storyItem.id);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyItem.id}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.message || "Failed to load work details for editing");
      }
      const full = await res.json();
      const targetAuthor: RosterUser = {
        id: full.authorId || storyItem.authorId,
        name: full.authorName || storyItem.authorName || null,
        email: full.authorEmail || storyItem.authorEmail || "",
        role: "AUTHOR",
        bio: full.authorBio || null,
        avatarUrl: full.authorAvatarUrl || null,
        isFeatured: false,
        sortOrder: 0,
        createdAt: full.createdAt || storyItem.createdAt || "",
      };
      const workType = String(full.submissionType || storyItem.submissionType || "STORY").toUpperCase();
      setEditingCatalogStory(full);

      if (workType === "STORY") {
        const html = convertMarkdownToHtml(full.content || "");
        setStoryAuthorTarget(targetAuthor);
        setStoryStudioTitle(full.title || "");
        setStoryStudioDescription(full.description || "");
        setStoryStudioCategory(full.category || "Fiction");
        setStoryStudioContent(html);
        setStoryStudioCoverFile(null);
        setStoryStudioCoverPreview(full.coverImageUrl ? formatAssetUrl(full.coverImageUrl) : null);
        setStoryStudioActiveTab("write");
        setAuthorStoryStudioOpen(true);
      } else if (workType === "PAINTING") {
        resetAddSubmissionPaintingState();
        const galleryItems: Array<{ id: string; file?: File; url?: string; previewUrl: string; name: string }> = [];
        const mdImgRegex = /!\[(.*?)\]\((.*?)\)/g;
        let match: RegExpExecArray | null;
        let idx = 0;
        while ((match = mdImgRegex.exec(full.content || "")) !== null) {
          const rawUrl = (match[2] || "").trim();
          if (rawUrl) {
            galleryItems.push({
              id: `edit_paint_${Date.now()}_${idx}`,
              url: rawUrl,
              previewUrl: formatAssetUrl(rawUrl),
              name: (match[1] || "").trim() || `Artwork ${idx + 1}`,
            });
            idx++;
          }
        }
        if (galleryItems.length === 0 && full.mediaUrl) {
          galleryItems.push({
            id: `edit_paint_${Date.now()}_0`,
            url: full.mediaUrl,
            previewUrl: formatAssetUrl(full.mediaUrl),
            name: full.title || "Artwork 1",
          });
        }
        setAddSubmissionAuthorTarget(targetAuthor);
        setAddSubmissionType("PAINTING");
        setAddSubmissionTitle(full.title || "");
        setAddSubmissionDescription(full.description || "");
        setAddSubmissionPaintingImages(galleryItems);
        const firstUrl = galleryItems[0]?.url || "";
        if (full.coverImageUrl && full.coverImageUrl !== firstUrl) {
          setAddSubmissionPaintingCoverRawUrl(full.coverImageUrl);
          setAddSubmissionPaintingCoverPreview(formatAssetUrl(full.coverImageUrl));
        } else {
          setAddSubmissionPaintingCoverRawUrl(null);
          setAddSubmissionPaintingCoverPreview(null);
        }
        setAddSubmissionError(null);
        setAddSubmissionModalOpen(true);
      } else {
        resetAddSubmissionPaintingState();
        setAddSubmissionAuthorTarget(targetAuthor);
        setAddSubmissionType("VIDEO");
        setAddSubmissionTitle(full.title || "");
        setAddSubmissionDescription(full.description || "");
        setAddSubmissionVideoUrl(full.mediaUrl || "");
        setAddSubmissionVideoDuration(null);
        setAddSubmissionVideoDurationSeconds(null);
        setAddSubmissionVideoDurationError(null);
        setCheckingAddSubmissionVideoDuration(false);
        setAddSubmissionPaintingFile(null);
        setAddSubmissionPaintingPreview(full.coverImageUrl ? formatAssetUrl(full.coverImageUrl) : null);
        setAddSubmissionError(null);
        setAddSubmissionModalOpen(true);
      }
    } catch (err: any) {
      console.error(err);
      alert(err?.message || "Failed to load work for editing");
    } finally {
      setLoadingEditStoryId(null);
    }
  };

  const handleAuthorStorySubmit = async (publishDirectly: boolean) => {
    if (!storyAuthorTarget) return;

    const rawEditorHtml = authorEditorRef.current ? authorEditorRef.current.innerHTML : storyStudioContent;
    const markdownContent = convertHtmlToMarkdown(rawEditorHtml);

    if (!storyStudioTitle.trim() || !markdownContent.trim()) {
      alert("Please enter a title and content.");
      return;
    }

    setSavingAuthorStory(true);
    try {
      const isEditing = Boolean(editingCatalogStory);
      const res = await apiFetch(
        isEditing ? `${API_BASE_URL}/stories/${editingCatalogStory.id}` : `${API_BASE_URL}/stories`,
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isEditing
              ? {
                  title: storyStudioTitle.trim(),
                  description: storyStudioDescription.trim(),
                  content: markdownContent,
                  category: storyStudioCategory,
                }
              : {
                  title: storyStudioTitle.trim(),
                  description: storyStudioDescription.trim() || undefined,
                  content: markdownContent,
                  category: storyStudioCategory,
                  authorId: storyAuthorTarget.id,
                  status: publishDirectly ? "APPROVED" : "DRAFT",
                },
          ),
        },
      );

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || (isEditing ? "Failed to update article" : "Failed to create article"));
      }

      const story = await res.json();

      if (storyStudioCoverFile) {
        const formData = new FormData();
        formData.append("file", storyStudioCoverFile);
        await apiFetch(`${API_BASE_URL}/stories/${story.id}/cover`, {
          method: "POST",
          body: formData,
        });
      }

      if (isEditing) {
        setFeedbackMessage(`Article '${storyStudioTitle.trim()}' updated!`);
        fetch("/api/revalidate?path=/").catch(() => {});
      } else if (publishDirectly) {
        setFeedbackMessage(`Article '${storyStudioTitle}' created & published for ${storyAuthorTarget.name || storyAuthorTarget.email}!`);
        fetch("/api/revalidate?path=/").catch(() => {});
      } else {
        setFeedbackMessage(`Article draft created for ${storyAuthorTarget.name || storyAuthorTarget.email}!`);
      }

      setAuthorStoryStudioOpen(false);
      setEditingCatalogStory(null);
      setStoryStudioTitle("");
      setStoryStudioDescription("");
      setStoryStudioContent("");
      setStoryStudioCoverFile(null);
      setStoryStudioCoverPreview(null);
      fetchDashboardData("catalog");
      setTimeout(() => setFeedbackMessage(null), 3500);
    } catch (err: any) {
      console.error(err);
      alert(err.message || (editingCatalogStory ? "Error updating article" : "Error creating article for author"));
    } finally {
      setSavingAuthorStory(false);
    }
  };

  const getAddSubmissionVideoEmbed = (url: string) => {
    const clean = url.trim();
    const ytMatch = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/);
    if (ytMatch) return { type: "youtube" as const, id: ytMatch[1], embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}` };
    const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) return { type: "vimeo" as const, id: vimeoMatch[1], embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
    const dmMatch = clean.match(/(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/)([a-zA-Z0-9]+)/);
    if (dmMatch) return { type: "dailymotion" as const, id: dmMatch[1], embedUrl: `https://www.dailymotion.com/embed/video/${dmMatch[1]}` };
    const gdMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (gdMatch) return { type: "googledrive" as const, id: gdMatch[1], embedUrl: `https://drive.google.com/file/d/${gdMatch[1]}/preview` };
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(clean) || clean.startsWith("blob:") || /^https?:\/\/.*\/uploads\/.*video/i.test(clean)) {
      return { type: "direct" as const, directUrl: clean };
    }
    return null;
  };

  // Check video duration for Add Submission modal (YouTube only, < 30 mins)
  useEffect(() => {
    if (!addSubmissionVideoUrl.trim()) {
      setAddSubmissionVideoDuration(null);
      setAddSubmissionVideoDurationSeconds(null);
      setAddSubmissionVideoDurationError(null);
      setCheckingAddSubmissionVideoDuration(false);
      return;
    }

    const clean = addSubmissionVideoUrl.trim();
    const ytMatch = clean.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/
    );

    if (!ytMatch) {
      setAddSubmissionVideoDuration(null);
      setAddSubmissionVideoDurationSeconds(null);
      setAddSubmissionVideoDurationError("Only YouTube video links are accepted (under 30 minutes).");
      setCheckingAddSubmissionVideoDuration(false);
      return;
    }

    const videoId = ytMatch[1];
    let isCancelled = false;
    setCheckingAddSubmissionVideoDuration(true);
    setAddSubmissionVideoDurationError(null);

    fetch(`/api/youtube-duration?id=${encodeURIComponent(videoId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (isCancelled) return;
        setCheckingAddSubmissionVideoDuration(false);
        if (data.ok === false) {
          setAddSubmissionVideoDurationError(data.error || "This video exceeds the 30-minute limit.");
          setAddSubmissionVideoDurationSeconds(data.durationSeconds ?? null);
          setAddSubmissionVideoDuration(data.formattedDuration ?? null);
        } else {
          setAddSubmissionVideoDurationSeconds(data.durationSeconds ?? null);
          setAddSubmissionVideoDuration(data.formattedDuration ?? null);
          if (data.durationSeconds && data.durationSeconds > 1800) {
            setAddSubmissionVideoDurationError(
              `This video is ${data.formattedDuration} long. Only YouTube videos under 30 minutes are accepted.`
            );
          } else {
            setAddSubmissionVideoDurationError(null);
          }
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setCheckingAddSubmissionVideoDuration(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [addSubmissionVideoUrl]);

  const resetAddSubmissionPaintingState = () => {
    setAddSubmissionPaintingImages((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
      });
      return [];
    });
    setAddSubmissionPaintingCoverPreview((prev) => {
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return null;
    });
    setAddSubmissionPaintingCoverFile(null);
    setAddSubmissionPaintingCoverRawUrl(null);
    if (addSubmissionPaintingGalleryRef.current) addSubmissionPaintingGalleryRef.current.value = "";
    if (addSubmissionPaintingCoverRef.current) addSubmissionPaintingCoverRef.current.value = "";
  };

  const handleAddSubmissionPaintingImagesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newItems = Array.from(e.target.files).map((file, idx) => {
        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
        return {
          id: `ed_paint_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 7)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          name: cleanName || "",
        };
      });
      setAddSubmissionPaintingImages((prev) => [...prev, ...newItems]);
      setAddSubmissionError(null);
      if (addSubmissionPaintingGalleryRef.current) addSubmissionPaintingGalleryRef.current.value = "";
    }
  };

  const handleAddSubmissionPaintingNameChange = (id: string, name: string) => {
    setAddSubmissionPaintingImages((prev) => prev.map((item) => (item.id === id ? { ...item, name } : item)));
  };

  const handleAddSubmissionRemovePaintingImage = (id: string) => {
    setAddSubmissionPaintingImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && target.previewUrl.startsWith("blob:")) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleAddSubmissionMakePaintingCover = (index: number) => {
    if (index <= 0) return;
    setAddSubmissionPaintingImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.unshift(item);
      return copy;
    });
  };

  const handleAddSubmissionPaintingCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAddSubmissionPaintingCoverPreview((prev) => {
        if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setAddSubmissionPaintingCoverFile(file);
      if (addSubmissionPaintingCoverRef.current) addSubmissionPaintingCoverRef.current.value = "";
    }
  };

  const handleAuthorSubmissionSubmit = async (publishDirectly: boolean) => {
    if (!addSubmissionAuthorTarget) return;

    if (!addSubmissionTitle.trim()) {
      setAddSubmissionError("Please enter a title.");
      return;
    }
    if (!addSubmissionDescription.trim()) {
      setAddSubmissionError("Description is required.");
      return;
    }

    if (addSubmissionType === "PAINTING" && addSubmissionPaintingImages.length === 0) {
      setAddSubmissionError("Please upload at least one visual arts image.");
      return;
    }

    if (addSubmissionType === "VIDEO") {
      if (!addSubmissionVideoUrl.trim()) {
        setAddSubmissionError("Please enter a YouTube video URL.");
        return;
      }
      const clean = addSubmissionVideoUrl.trim();
      const ytMatch = clean.match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/
      );
      if (!ytMatch) {
        setAddSubmissionError("Only YouTube video URLs are accepted (must be under 30 minutes).");
        return;
      }
      const isUnchangedEditVideoUrl =
        Boolean(editingCatalogStory) &&
        clean === String(editingCatalogStory?.mediaUrl || "").trim();
      if (!isUnchangedEditVideoUrl) {
        if (checkingAddSubmissionVideoDuration) {
          setAddSubmissionError("Please wait while we verify video duration...");
          return;
        }
        if (addSubmissionVideoDurationError) {
          setAddSubmissionError(addSubmissionVideoDurationError);
          return;
        }
      }
      if (addSubmissionVideoDurationSeconds !== null && addSubmissionVideoDurationSeconds > 1800) {
        setAddSubmissionError("This video exceeds 30 minutes. Only YouTube videos under 30 minutes are accepted.");
        return;
      }
    }

    setSavingAddSubmission(true);
    setAddSubmissionError(null);
    try {
      let resolvedPrimaryMediaUrl: string | undefined = undefined;
      let resolvedCoverImageUrl: string | undefined = undefined;
      let paintingMarkdownContent = "";

      if (addSubmissionType === "PAINTING") {
        const uploadedGallery: Array<{ id: string; file?: File; url?: string; previewUrl: string; name: string }> = [];
        for (let i = 0; i < addSubmissionPaintingImages.length; i++) {
          const item = addSubmissionPaintingImages[i];
          if (item.file && (!item.url || item.url.startsWith("blob:"))) {
            const fd = new FormData();
            fd.append("file", item.file);
            const uploadRes = await apiFetch(`${API_BASE_URL}/uploads/image`, {
              method: "POST",
              body: fd,
            });
            if (!uploadRes.ok) {
              throw new Error(`Failed to upload artwork image #${i + 1}`);
            }
            const uploadData = await uploadRes.json();
            uploadedGallery.push({ ...item, url: uploadData.url });
          } else {
            uploadedGallery.push(item);
          }
        }
        setAddSubmissionPaintingImages(uploadedGallery);

        let dedicatedCoverUrl: string | undefined = undefined;
        if (addSubmissionPaintingCoverFile) {
          const fd = new FormData();
          fd.append("file", addSubmissionPaintingCoverFile);
          const uploadRes = await apiFetch(`${API_BASE_URL}/uploads/image`, {
            method: "POST",
            body: fd,
          });
          if (!uploadRes.ok) {
            throw new Error("Failed to upload dedicated cover image.");
          }
          const uploadData = await uploadRes.json();
          dedicatedCoverUrl = uploadData.url;
          setAddSubmissionPaintingCoverFile(null);
          setAddSubmissionPaintingCoverPreview((prev) => {
            if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
            return uploadData.url;
          });
        } else if (addSubmissionPaintingCoverPreview && !addSubmissionPaintingCoverPreview.startsWith("blob:")) {
          dedicatedCoverUrl = addSubmissionPaintingCoverRawUrl || addSubmissionPaintingCoverPreview;
        }

        resolvedPrimaryMediaUrl = uploadedGallery[0]?.url;
        resolvedCoverImageUrl = dedicatedCoverUrl || resolvedPrimaryMediaUrl;
        paintingMarkdownContent = uploadedGallery
          .map((item, idx) => {
            const safeName = (item.name || "").replace(/[\[\]\r\n]+/g, " ").trim() || `Artwork ${idx + 1}`;
            return `![${safeName}](${item.url || item.previewUrl})`;
          })
          .join("\n\n");
      }

      const isEditing = Boolean(editingCatalogStory);
      const videoCoverCleared =
        isEditing &&
        addSubmissionType === "VIDEO" &&
        !addSubmissionPaintingFile &&
        !addSubmissionPaintingPreview &&
        Boolean(editingCatalogStory?.coverImageUrl);
      const res = await apiFetch(
        isEditing ? `${API_BASE_URL}/stories/${editingCatalogStory.id}` : `${API_BASE_URL}/stories`,
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isEditing
              ? {
                  title: addSubmissionTitle.trim(),
                  description: addSubmissionDescription.trim(),
                  content: addSubmissionType === "PAINTING" ? paintingMarkdownContent : addSubmissionDescription.trim(),
                  submissionType: addSubmissionType,
                  mediaUrl:
                    addSubmissionType === "VIDEO"
                      ? addSubmissionVideoUrl.trim()
                      : addSubmissionType === "PAINTING"
                      ? resolvedPrimaryMediaUrl
                      : undefined,
                  ...(addSubmissionType === "PAINTING"
                    ? { coverImageUrl: resolvedCoverImageUrl }
                    : videoCoverCleared
                    ? { coverImageUrl: "" }
                    : {}),
                }
              : {
                  title: addSubmissionTitle.trim(),
                  description: addSubmissionDescription.trim(),
                  content: addSubmissionType === "PAINTING" ? paintingMarkdownContent : addSubmissionDescription.trim(),
                  category: addSubmissionType === "STORY" ? (addSubmissionCategory || "General") : undefined,
                  authorId: addSubmissionAuthorTarget.id,
                  submissionType: addSubmissionType,
                  mediaUrl:
                    addSubmissionType === "VIDEO"
                      ? addSubmissionVideoUrl.trim()
                      : addSubmissionType === "PAINTING"
                      ? resolvedPrimaryMediaUrl
                      : undefined,
                  coverImageUrl: addSubmissionType === "PAINTING" ? resolvedCoverImageUrl : undefined,
                  status: publishDirectly ? "APPROVED" : "DRAFT",
                },
          ),
        },
      );

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || `Failed to ${isEditing ? "update" : "create"} ${addSubmissionType.toLowerCase()}`);
      }

      const savedRecord = await res.json();

      if (addSubmissionType === "VIDEO" && addSubmissionPaintingFile) {
        const formData = new FormData();
        formData.append("file", addSubmissionPaintingFile);
        await apiFetch(`${API_BASE_URL}/stories/${savedRecord.id}/cover`, {
          method: "POST",
          body: formData,
        });
      }

      const typeName = addSubmissionType === "PAINTING" ? "Visual Arts" : "Video";
      const targetName = addSubmissionAuthorTarget.name || addSubmissionAuthorTarget.email;
      if (isEditing) {
        setFeedbackMessage(`${typeName} '${addSubmissionTitle.trim()}' updated!`);
        fetch("/api/revalidate?path=/").catch(() => {});
      } else if (publishDirectly) {
        setFeedbackMessage(`${typeName} '${addSubmissionTitle}' created & published for ${targetName}!`);
        fetch("/api/revalidate?path=/").catch(() => {});
      } else {
        setFeedbackMessage(`${typeName} draft created for ${targetName}!`);
      }

      setAddSubmissionModalOpen(false);
      setEditingCatalogStory(null);
      setAddSubmissionTitle("");
      setAddSubmissionDescription("");
      setAddSubmissionVideoUrl("");
      setAddSubmissionVideoDuration(null);
      setAddSubmissionVideoDurationSeconds(null);
      setAddSubmissionVideoDurationError(null);
      setCheckingAddSubmissionVideoDuration(false);
      setAddSubmissionPaintingFile(null);
      setAddSubmissionPaintingPreview(null);
      resetAddSubmissionPaintingState();
      setAddSubmissionError(null);
      fetchDashboardData("catalog");
      setTimeout(() => setFeedbackMessage(null), 3500);
    } catch (err: any) {
      console.error(err);
      setAddSubmissionError(err.message || `Error creating ${addSubmissionType.toLowerCase()}`);
    } finally {
      setSavingAddSubmission(false);
    }
  };

  const handleSaveEditorsNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/settings/editors-note`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorsNoteTitle.trim(),
          note: editorsNoteContent.trim(),
        }),
      });

      if (res.ok) {
        setFeedbackMessage("Editor's Note title and message updated successfully!");
        fetch("/api/revalidate?path=/").catch(() => {});
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        alert("Failed to update Editor's Note");
      }
    } catch (err) {
      console.error("Error saving Editor's Note", err);
      alert("Error updating Editor's Note");
    } finally {
      setSavingSettings(false);
    }
  };

  const fetchCatalogCounts = async () => {
    try {
      const [allRes, pubRes, unpubRes] = await Promise.all([
        apiFetch(`${API_BASE_URL}/stories?status=CATALOG&limit=1`),
        apiFetch(`${API_BASE_URL}/stories?status=APPROVED&limit=1`),
        apiFetch(`${API_BASE_URL}/stories?status=UNPUBLISHED&limit=1`),
      ]);
      const allJson = allRes.ok ? await allRes.json() : null;
      const pubJson = pubRes.ok ? await pubRes.json() : null;
      const unpubJson = unpubRes.ok ? await unpubRes.json() : null;
      setCatalogCounts({
        all: allJson?.meta?.total ?? 0,
        published: pubJson?.meta?.total ?? 0,
        unpublished: unpubJson?.meta?.total ?? 0,
      });
    } catch (err) {
      console.error("Failed to fetch catalog counts", err);
    }
  };

  const loadMoreCatalogStories = React.useCallback(async () => {
    if (catalogLoadingMore || catalogMeta.page >= catalogMeta.totalPages || activeTab !== "catalog") return;
    setCatalogLoadingMore(true);
    const nextPage = catalogMeta.page + 1;
    try {
      const cStatus = catalogStatusFilter === "APPROVED" ? "APPROVED" : catalogStatusFilter === "UNPUBLISHED" ? "UNPUBLISHED" : "CATALOG";
      const cType = catalogTypeFilter !== "ALL" ? `&submissionType=${catalogTypeFilter}` : "";
      const cCat = catalogCategoryFilter !== "ALL" ? `&category=${encodeURIComponent(catalogCategoryFilter)}` : "";
      const cSort = catalogSortBy !== "newest" ? `&sortBy=${catalogSortBy}` : "";
      const cSearch = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : "";
      const cRes = await apiFetch(`${API_BASE_URL}/stories?status=${cStatus}&page=${nextPage}&limit=12${cType}${cCat}${cSort}${cSearch}`);
      if (cRes.ok) {
        const json = await cRes.json();
        const newItems = json.data || (Array.isArray(json) ? json : []);
        setAllStories((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const filtered = newItems.filter((s: PendingStory) => !existingIds.has(s.id));
          return [...prev, ...filtered];
        });
        setCatalogMeta((prev) => ({
          ...prev,
          page: nextPage,
          total: json.meta?.total ?? prev.total,
          totalPages: json.meta?.totalPages ?? prev.totalPages,
        }));
      }
    } catch (err) {
      console.error("Failed to load more catalog stories", err);
    } finally {
      setCatalogLoadingMore(false);
    }
  }, [catalogLoadingMore, catalogMeta, activeTab, catalogStatusFilter, catalogTypeFilter, catalogCategoryFilter, catalogSortBy, searchQuery]);

  // IntersectionObserver for Infinite Scroll in Catalog Tab
  useEffect(() => {
    if (activeTab !== "catalog" || loading || catalogLoadingMore || catalogMeta.page >= catalogMeta.totalPages) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && catalogMeta.page < catalogMeta.totalPages) {
          loadMoreCatalogStories();
        }
      },
      { threshold: 0.1 }
    );

    if (catalogSentinelRef.current) {
      observer.observe(catalogSentinelRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [activeTab, loading, catalogLoadingMore, catalogMeta, loadMoreCatalogStories]);

  // Initial mount: verify credentials once & register notification updates
  useEffect(() => {
    checkAuthAndFetchData(true);

    const handleNotifUpdate = () => {
      apiFetch(`${API_BASE_URL}/notifications/unread-count`).then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setUnreadNotificationCount(d.count || 0);
        }
      });
      if (activeTabRef.current === "notifications" || activeTabRef.current === "logs") {
        fetchDashboardData(activeTabRef.current as TabType, currentPageRef.current);
      }
    };

    window.addEventListener("akam_notification_updated", handleNotifUpdate);
    return () => {
      window.removeEventListener("akam_notification_updated", handleNotifUpdate);
    };
  }, []);

  useEffect(() => {
    if (user && ["EDITOR", "ADMIN", "MODERATOR"].includes(user.role)) {
      fetchDashboardData(activeTab, currentPage, searchQuery, emagazineSubTab, mediaCategoryFilter);
    }
  }, [
    activeTab,
    currentPage,
    authorSortField,
    authorSortOrder,
    reportStatusFilter,
    reportTypeFilter,
    inquiryStatusFilter,
    eventFilterType,
    emagazineSubTab,
    mediaCategoryFilter,
    catalogStatusFilter,
    catalogTypeFilter,
    catalogCategoryFilter,
    catalogSortBy,
  ]);

  // Server-side debounced search handler
  useEffect(() => {
    const timer = setTimeout(() => {
      if (user && ["EDITOR", "ADMIN", "MODERATOR"].includes(user.role)) {
        fetchDashboardData(activeTab, 1, searchQuery, emagazineSubTab);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleReview = async (
    storyId: string,
    decision: "APPROVED" | "REJECTED" | "APPROVED_EMAGAZINE" | "PUBLISHED_EMAGAZINE" | "PENDING",
    note?: string
  ) => {
    setActionLoading(true);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyId}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ decision, rejectionNote: note }),
      });

      if (res.ok) {
        triggerRevalidation("stories");
        if (decision === "APPROVED") {
          setFeedbackMessage("Submission approved and published to public works catalog.");
        } else if (decision === "PUBLISHED_EMAGAZINE") {
          setFeedbackMessage("Submission officially published to AKAM Magazine.");
        } else if (decision === "APPROVED_EMAGAZINE") {
          setFeedbackMessage("Submission moved to Magazine Pending Queue.");
        } else if (decision === "PENDING") {
          setFeedbackMessage("Story moved back to Pending Review Queue.");
        } else {
          setFeedbackMessage("Submission rejected.");
        }
        setSelectedStory(null);
        setRejectingStory(null);
        setRejectionNote("");
        fetchDashboardData(activeTab, currentPage, searchQuery, emagazineSubTab);
      } else {
        const errData = await res.json();
        alert(errData.message || "Failed to review submission");
      }
    } catch (err) {
      console.error(err);
      alert("Error reviewing submission");
    } finally {
      setActionLoading(false);
      setTimeout(() => setFeedbackMessage(null), 3500);
    }
  };

  const handleUpdateReportStatus = async (
    reportId: string,
    status: "RESOLVED" | "DISMISSED" | "DISPUTED",
    action?: "RESTORE" | "UNPUBLISH" | "DISMISS",
    editorialNote?: string,
  ) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, action, editorialNote }),
      });
      if (res.ok) {
        if (status === "DISPUTED") {
          setFeedbackMessage("Work placed under dispute review. Content is now hidden from public catalog.");
        } else if (action === "RESTORE") {
          setFeedbackMessage("Dispute resolved! Work has been restored and published.");
        } else if (action === "UNPUBLISH") {
          setFeedbackMessage("Dispute resolved! Work has been unpublished.");
        } else {
          setFeedbackMessage(`Report marked as ${status.toLowerCase()}.`);
        }
        fetchDashboardData("reports", currentPage, searchQuery);
        fetchPendingReportsCount();
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Failed to update report status");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating report status");
    }
  };

  const handleConfirmDisputeAction = async () => {
    if (!disputeModalReport) return;
    setDisputeActionSaving(true);
    setDisputeActionError(null);
    try {
      await handleUpdateReportStatus(
        disputeModalReport.id,
        "DISPUTED",
        undefined,
        disputeEditorialReason.trim() || undefined,
      );
      setDisputeModalReport(null);
      setDisputeEditorialReason("");
    } catch (err: any) {
      setDisputeActionError(err?.message || "Failed to place work under dispute.");
    } finally {
      setDisputeActionSaving(false);
    }
  };

  const handleUpdateInquiryStatus = async (id: string, status: "RESOLVED" | "DISMISSED") => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editorial/contact-inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setFeedbackMessage(`Contact inquiry marked as ${status.toLowerCase()}.`);
        fetchDashboardData("inquiries", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        alert("Failed to update inquiry status");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCommentFromReport = async (commentId: string, reportId: string) => {
    if (!confirm("Are you sure you want to delete this reported comment?")) return;
    setActionLoading(true);
    try {
      const delRes = await apiFetch(`${API_BASE_URL}/stories/comments/${commentId}`, {
        method: "DELETE",
      });
      if (delRes.ok) {
        await apiFetch(`${API_BASE_URL}/editorial/reports/${reportId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "RESOLVED" }),
        });
        setFeedbackMessage("Reported comment deleted successfully.");
        fetchDashboardData("reports", currentPage, searchQuery);
        fetchPendingReportsCount();
      } else {
        alert("Failed to delete comment");
      }
    } catch (err) {
      console.error("Error deleting reported comment", err);
      alert("Error deleting reported comment");
    } finally {
      setActionLoading(false);
      setTimeout(() => setFeedbackMessage(null), 3500);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setFeedbackMessage("User role updated successfully!");
        if (user && userId === user.id) {
          const updated = { ...user, role: newRole as any };
          setUser(updated);
          localStorage.setItem("akam_user", JSON.stringify(updated));
          window.dispatchEvent(new Event("akam_user_updated"));
        }
        if (viewingAuthorDetails && viewingAuthorDetails.id === userId) {
          setViewingAuthorDetails((prev) => (prev ? { ...prev, role: newRole as any } : null));
        }
        fetchDashboardData();
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        alert("Failed to update user role");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating role");
    }
  };

  const handleToggleFeaturedAuthor = async (userId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${userId}/toggle-featured`, {
        method: "PATCH",
      });
      if (res.ok) {
        setFeedbackMessage("Masika featured author status updated!");
        if (viewingAuthorDetails && viewingAuthorDetails.id === userId) {
          setViewingAuthorDetails((prev) => (prev ? { ...prev, isFeatured: !prev.isFeatured } : null));
        }
        fetchDashboardData("authors", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || "Failed to update featured author status");
      }
    } catch (e) {
      console.error(e);
      alert("Error toggling featured author status");
    }
  };

  const handleSortOrderChange = async (userId: string, sortOrder: number) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${userId}/sort-order`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder }),
      });
      if (res.ok) {
        setFeedbackMessage("Author priority order updated!");
        if (viewingAuthorDetails && viewingAuthorDetails.id === userId) {
          setViewingAuthorDetails((prev) => (prev ? { ...prev, sortOrder } : null));
        }
        fetchDashboardData("authors", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || "Failed to update author priority order");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating author priority order");
    }
  };

  const handleToggleShadowBan = async (userId: string) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${userId}/toggle-shadow-ban`, {
        method: "PATCH",
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedbackMessage(data.isShadowBanned ? "Author shadow banned (all works and public profile hidden)!" : "Author restored from shadow ban!");
        if (viewingAuthorDetails && viewingAuthorDetails.id === userId) {
          setViewingAuthorDetails((prev) => (prev ? { ...prev, isShadowBanned: Boolean(data.isShadowBanned) } : null));
        }
        fetchDashboardData("authors", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || "Failed to update author shadow ban status");
      }
    } catch (e) {
      console.error(e);
      alert("Error toggling author shadow ban status");
    }
  };

  const handleCreateAuthorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorFormName.trim() || !authorFormEmail.trim()) {
      alert("Name and email are required.");
      return;
    }

    setSavingAuthor(true);
    try {
      let avatarUrl = "";
      if (authorFormAvatarFile) {
        const formData = new FormData();
        formData.append("file", authorFormAvatarFile);
        const upRes = await apiFetch(`${API_BASE_URL}/uploads/image`, {
          method: "POST",
          body: formData,
        });
        if (upRes.ok) {
          const json = await upRes.json();
          avatarUrl = json.url;
        }
      }

      const res = await apiFetch(`${API_BASE_URL}/users/create-author`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: authorFormName.trim(),
          email: authorFormEmail.trim(),
          phone: authorFormPhone.trim() || undefined,
          privacyPolicyAccepted: true,
          bio: authorFormBio.trim(),
          avatarUrl: avatarUrl || undefined,
          isFeatured: authorFormIsFeatured,
          sortOrder: authorFormSortOrder,
        }),
      });

      if (res.ok) {
        setFeedbackMessage(`Author '${authorFormName}' registered successfully!`);
        triggerRevalidation("authors");
        setRegisterAuthorModalOpen(false);
        setAuthorFormName("");
        setAuthorFormEmail("");
        setAuthorFormPhone("");
        setAuthorFormBio("");
        setAuthorFormAvatarFile(null);
        setAuthorFormAvatarPreview(null);
        setAuthorFormIsFeatured(false);
        setAuthorFormSortOrder(0);
        fetchDashboardData("authors", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        const errData = await res.json();
        alert(errData.message || "Failed to register author");
      }
    } catch (err) {
      console.error(err);
      alert("Error registering author");
    } finally {
      setSavingAuthor(false);
    }
  };

  const handleOpenEditAuthor = (user: RosterUser) => {
    setEditingAuthorTarget(user);
    setAuthorEditName(user.name || "");
    setAuthorEditEmail(user.email || "");
    setAuthorEditPhone(user.phone || "+91 98470 12345");
    setAuthorEditBio(user.bio || "");
    setAuthorEditRole(user.role === "ADMIN" ? "EDITOR" : user.role || "AUTHOR");
    setAuthorEditAvatarFile(null);
    setAuthorEditAvatarPreview(user.avatarUrl ? formatAssetUrl(user.avatarUrl) : null);
    setAuthorEditIsFeatured(Boolean(user.isFeatured));
    setAuthorEditSortOrder(user.sortOrder ?? 0);
    setAuthorEditIsShadowBanned(Boolean(user.isShadowBanned));
    setEditAuthorModalOpen(true);
  };

  const handleUpdateAuthorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAuthorTarget) return;

    if (!authorEditName.trim() || !authorEditEmail.trim()) {
      alert("Name and email are required.");
      return;
    }

    setSavingEditAuthor(true);
    try {
      let avatarUrl = authorEditAvatarPreview ? editingAuthorTarget.avatarUrl : null;

      if (authorEditAvatarFile) {
        const formData = new FormData();
        formData.append("file", authorEditAvatarFile);
        const upRes = await apiFetch(`${API_BASE_URL}/uploads/image`, {
          method: "POST",
          body: formData,
        });
        if (upRes.ok) {
          const json = await upRes.json();
          avatarUrl = json.url;
        } else {
          alert("Failed to upload new profile avatar picture.");
          setSavingEditAuthor(false);
          return;
        }
      }

      const res = await apiFetch(`${API_BASE_URL}/users/${editingAuthorTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: authorEditName.trim(),
          email: authorEditEmail.trim(),
          phone: authorEditPhone.trim() || null,
          bio: authorEditBio.trim(),
          role: authorEditRole,
          avatarUrl: avatarUrl || null,
          isFeatured: authorEditRole === "AUTHOR" ? authorEditIsFeatured : false,
          sortOrder: authorEditRole === "AUTHOR" ? authorEditSortOrder : 0,
          isShadowBanned: authorEditRole === "AUTHOR" ? authorEditIsShadowBanned : false,
        }),
      });

      if (res.ok) {
        setFeedbackMessage(`Author '${authorEditName}' updated successfully!`);
        triggerRevalidation("authors");
        setEditAuthorModalOpen(false);
        setEditingAuthorTarget(null);
        fetchDashboardData("authors", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || "Failed to update author profile");
      }
    } catch (err) {
      console.error(err);
      alert("Error updating author profile");
    } finally {
      setSavingEditAuthor(false);
    }
  };

  const handleOpenDeleteAuthor = (user: RosterUser) => {
    setDeletingAuthorTarget(user);
    setDeleteAuthorModalOpen(true);
  };

  const handleConfirmDeleteAuthor = async () => {
    if (!deletingAuthorTarget) return;
    setDeletingAuthorLoading(true);
    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${deletingAuthorTarget.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setFeedbackMessage(`User '${deletingAuthorTarget.name || deletingAuthorTarget.email}' deleted successfully.`);
        triggerRevalidation("authors");
        setDeleteAuthorModalOpen(false);
        setDeletingAuthorTarget(null);
        fetchDashboardData("authors", currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || "Failed to delete user");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting user");
    } finally {
      setDeletingAuthorLoading(false);
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    if (!confirm("Are you sure you want to delete this content?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedbackMessage("Content deleted successfully.");
        triggerRevalidation("stories");
        fetchDashboardData();
        fetchPendingReportsCount();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUnpublishStory = (storyId: string, storyTitle: string) => {
    setUnpublishTarget({ id: storyId, title: storyTitle });
    setUnpublishReason("");
    setUnpublishError(null);
  };

  const handleConfirmUnpublish = async () => {
    if (!unpublishTarget) return;
    if (!unpublishReason.trim()) {
      setUnpublishError("Please provide a reason for unpublishing.");
      return;
    }
    setUnpublishSaving(true);
    setUnpublishError(null);
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${unpublishTarget.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "UNPUBLISHED", rejectionNote: unpublishReason.trim() }),
      });
      if (res.ok) {
        setFeedbackMessage("Content unpublished successfully. The author has been notified.");
        setAllStories((prev) =>
          prev.map((s) => (s.id === unpublishTarget.id ? { ...s, status: "UNPUBLISHED" as const } : s))
        );
        triggerRevalidation("stories");
        fetchDashboardData(activeTab, currentPage, searchQuery);
        setUnpublishTarget(null);
        setTimeout(() => setFeedbackMessage(null), 4000);
      } else {
        const err = await res.json();
        setUnpublishError(err.message || "Failed to unpublish content.");
      }
    } catch (err) {
      console.error(err);
      setUnpublishError("Network error. Please try again.");
    } finally {
      setUnpublishSaving(false);
    }
  };


  const handlePublishStory = async (storyId: string) => {
    if (!confirm("Publish this content to the live public catalog?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "APPROVED" }),
      });
      if (res.ok) {
        setFeedbackMessage("Content published to live catalog successfully!");
        setAllStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, status: "APPROVED" as const } : s))
        );
        triggerRevalidation("stories");
        fetchDashboardData(activeTab, currentPage, searchQuery);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.message || "Failed to publish content");
      }
    } catch (err) {
      console.error(err);
      alert("Error publishing content");
    }
  };

  const handleToggleFeaturedStory = async (storyId: string) => {
    // Optimistic UI update
    setAllStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, isFeatured: !s.isFeatured } : s))
    );
    try {
      const res = await apiFetch(`${API_BASE_URL}/stories/${storyId}/toggle-featured`, {
        method: "PATCH",
      });
      if (res.ok) {
        const updated = await res.json();
        setAllStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, isFeatured: updated.isFeatured } : s))
        );
        setFeedbackMessage(
          updated.isFeatured
            ? "Story marked as Featured on homepage!"
            : "Story removed from Featured."
        );
        triggerRevalidation("stories");
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        // Revert on failure
        setAllStories((prev) =>
          prev.map((s) => (s.id === storyId ? { ...s, isFeatured: !s.isFeatured } : s))
        );
        const err = await res.json();
        alert(err.message || "Failed to toggle featured status");
      }
    } catch (err) {
      console.error(err);
      // Revert on error
      setAllStories((prev) =>
        prev.map((s) => (s.id === storyId ? { ...s, isFeatured: !s.isFeatured } : s))
      );
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCatName.trim(),
          description: newCatDesc.trim() || undefined,
        }),
      });
      if (res.ok) {
        setNewCatName("");
        setNewCatDesc("");
        setFeedbackMessage(`Category "${newCatName.trim()}" created successfully!`);
        fetchAllPlatformCategories();
        fetchDashboardData();
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.message || "Failed to create category");
      }
    } catch (e) {
      console.error(e);
      alert("Error creating category");
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    try {
      const res = await apiFetch(`${API_BASE_URL}/categories/${catId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedbackMessage("Category deleted successfully.");
        fetchAllPlatformCategories();
        fetchDashboardData();
        setTimeout(() => setFeedbackMessage(null), 3000);
      } else {
        alert("Failed to delete category");
      }
    } catch (e) {
      console.error(e);
      alert("Error deleting category");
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

  const renderStoryContent = (contentStr?: string | null) => {
    if (!contentStr || typeof contentStr !== "string" || !contentStr.trim()) {
      return (
      null
      );
    }

    // Split content at image boundaries
    const withHtmlImgs = contentStr.replace(/!\[(.*?)\]\((.*?)\)/g, (_m, alt, src) => `<img src="${formatAssetUrl(src)}" alt="${alt}" />`);
    const imgRegex = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
    const parts: Array<{ type: "text"; value: string } | { type: "image"; src: string; alt: string }> = [];
    let lastIndex = 0;
    let match;

    while ((match = imgRegex.exec(withHtmlImgs)) !== null) {
      if (match.index > lastIndex) {
        const chunk = withHtmlImgs.substring(lastIndex, match.index);
        if (chunk.trim()) parts.push({ type: "text", value: chunk });
      }
      const src = match[1];
      if (src) parts.push({ type: "image", src: formatAssetUrl(src), alt: "Story Inline Image" });
      lastIndex = imgRegex.lastIndex;
    }
    if (lastIndex < withHtmlImgs.length) {
      const chunk = withHtmlImgs.substring(lastIndex);
      if (chunk.trim()) parts.push({ type: "text", value: chunk });
    }
    if (parts.length === 0) parts.push({ type: "text", value: contentStr });

    return (
      <div className="space-y-4 pt-2 text-gray-900 font-normal text-base sm:text-lg max-w-3xl mx-auto">
        {parts.map((part, idx) => {
          if (part.type === "image") {
            return (
              <div
                key={idx}
                className="my-6 sm:my-8 flex justify-center group cursor-zoom-in relative"
                onClick={() =>
                  setLightboxState({
                    isOpen: true,
                    images: [{ src: part.src, alt: part.alt }],
                    initialIndex: 0,
                    title: selectedStory?.title || "Story Illustration",
                    subtitle: selectedStory ? `By ${selectedStory.authorName || selectedStory.authorEmail || "Author"}` : undefined,
                    badgeLabel: "Artwork",
                  })
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={formatAssetUrl(part.src)}
                  alt={part.alt}
                  className="w-auto max-w-full h-auto max-h-[500px] object-contain rounded-2xl shadow-xs border border-gray-100 group-hover:brightness-95 transition-all"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                  }}
                />
                <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shadow-md pointer-events-none">
                  <Maximize2 className="w-3.5 h-3.5 text-[#E4F953]" />
                  <span>Expand Image</span>
                </div>
              </div>
            );
          }

          const renderedChunkHtml = convertMarkdownToHtml(part.value);
          return (
            <div
              key={idx}
              className="prose prose-lg max-w-none text-gray-900 leading-[1.9] font-normal [&_p]:mb-6 [&_p]:mt-0 [&_p]:leading-[1.9] [&_p]:text-[#1A1A1A] [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_a]:text-emerald-700 [&_a]:underline [&_a]:font-medium [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-gray-950 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-gray-900 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-4 [&_blockquote]:py-2 [&_blockquote]:italic [&_blockquote]:my-4 [&_blockquote]:bg-gray-50/70 [&_blockquote]:rounded-r-xl"
              dangerouslySetInnerHTML={{ __html: renderedChunkHtml }}
            />
          );
        })}
      </div>
    );
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center font-poppins">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black mb-4"></div>
          <p className="text-gray-900 text-sm font-semibold tracking-wider">Verifying Editorial Credentials...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white font-poppins flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-[#040706] text-[#E4F953] rounded-full flex items-center justify-center mb-4 shadow-md">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Editorial Portal Access</h1>
        <p className="text-sm text-gray-500 max-w-md mb-8 leading-relaxed">
          Sign in with your editor credentials to access the submission review queue and editorial management system.
        </p>
        <Button variant="primary" size="lg" onClick={() => setAuthModalOpen(true)} className="px-8 py-3 cursor-pointer">
          Sign In as Editor
        </Button>
        <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} onSuccess={() => checkAuthAndFetchData()} />
      </div>
    );
  }

  if (!["EDITOR", "ADMIN", "MODERATOR"].includes(user.role)) {
    return (
      <div className="min-h-screen bg-white font-poppins flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center mb-4">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <span className="bg-[#E4F953] text-[#040706] font-bold text-xs uppercase tracking-wider px-3 py-1 rounded-xl mb-3">Role: {user.role}</span>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Editorial Privileges Required</h1>
        <p className="text-sm text-gray-500 max-w-md mb-8 leading-relaxed">
          Your account does not currently have Editorial or Admin permissions to review content queue.
        </p>
        <div className="flex gap-4">
          <Link href="/">
            <Button variant="secondary" size="md" className="border border-gray-300">
              Return to Homepage
            </Button>
          </Link>
          <Link href="/profile">
            <Button variant="primary" size="md">
              My Author Profile
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#F9FAFB] font-poppins flex flex-col lg:flex-row text-left overflow-hidden">
      {/* Mobile Top Navbar (Single Clean Bar) */}
      <div className="lg:hidden bg-white border-b border-gray-200 text-gray-900 p-4 flex items-center justify-between shrink-0 z-40 shadow-xs">
        <Link href="/" className="flex items-center shrink-0 group">
          <Image src={akamLogo} alt="AKAM Digital Logo" priority className="h-10 w-auto object-contain" />
        </Link>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 text-gray-700 hover:text-black focus:outline-none cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          {mobileSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Backdrop Overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-xs transition-opacity" onClick={() => setMobileSidebarOpen(false)} />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 z-50 w-72 h-full bg-white border-r border-gray-200 text-gray-900 flex flex-col justify-between p-4 lg:p-6 transition-all duration-300 shadow-xl lg:shadow-xs shrink-0 overflow-y-auto lg:static lg:translate-x-0 ${
          mobileSidebarOpen ? "left-0" : "-left-full lg:left-0"
        }`}
      >
        <div>
          {/* Logo & Space Identifier */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <Link href="/" className="flex items-center shrink-0 group">
              <Image src={akamLogo} alt="AKAM Digital Logo" priority className="h-10 w-auto object-contain" />
            </Link>
            <div className="flex items-center gap-1">
              <Link href="/" title="View Public Site" className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full text-gray-600 transition-colors">
                <ExternalLink className="w-4 h-4" />
              </Link>
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="lg:hidden p-2 text-gray-700 hover:text-black focus:outline-none cursor-pointer"
                aria-label="Close Navigation Menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Page Navigation Links */}
          <nav className="space-y-2">
            {user?.role === "MODERATOR" ? (
              <>
                <div className="px-4 py-2 border-b border-gray-100 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Moderation Portal</span>
                </div>

                <button
                  onClick={() => handleTabChange("reports")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "reports" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Flag className={`w-4 h-4 shrink-0 ${activeTab === "reports" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Reported Content</span>
                </button>

                <button
                  onClick={() => handleTabChange("communities")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "communities" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Users className={`w-4 h-4 shrink-0 ${activeTab === "communities" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Community Moderation</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleTabChange("queue")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "queue" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Layers className={`w-4 h-4 shrink-0 ${activeTab === "queue" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Pending Review Queue</span>
                </button>

                <button
                  onClick={() => handleTabChange("subscriptions")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "subscriptions" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <CreditCard className={`w-4 h-4 shrink-0 ${activeTab === "subscriptions" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Subscriptions & Passes</span>
                </button>

                <button
                  onClick={() => handleTabChange("emagazine")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "emagazine" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <BookOpen className={`w-4 h-4 shrink-0 ${activeTab === "emagazine" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Magazine Collection</span>
                </button>

                <button
                  onClick={() => handleTabChange("authors")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "authors" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Users className={`w-4 h-4 shrink-0 ${activeTab === "authors" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>User Roster</span>
                </button>

                <button
                  onClick={() => handleTabChange("catalog")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "catalog" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <BookOpen className={`w-4 h-4 shrink-0 ${activeTab === "catalog" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Published Catalog</span>
                </button>

                <button
                  onClick={() => handleTabChange("categories")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "categories" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Tag className={`w-4 h-4 shrink-0 ${activeTab === "categories" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Categories & Taxonomy</span>
                </button>

                <button
                  onClick={() => handleTabChange("editors-note")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "settings" || activeTab === "editors-note"
                      ? "bg-[#040706] text-white shadow-xs"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <FileText className={`w-4 h-4 shrink-0 ${activeTab === "settings" || activeTab === "editors-note" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Home Page Editor's Note</span>
                </button>

                <button
                  onClick={() => handleTabChange("reports")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "reports" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Flag className={`w-4 h-4 shrink-0 ${activeTab === "reports" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Reported Content</span>
                </button>

                <button
                  onClick={() => handleTabChange("inquiries")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "inquiries" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Mail className={`w-4 h-4 shrink-0 ${activeTab === "inquiries" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Contact Inquiries</span>
                </button>

                <button
                  onClick={() => handleTabChange("communities")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "communities" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Users className={`w-4 h-4 shrink-0 ${activeTab === "communities" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Community Moderation</span>
                </button>

                <button
                  onClick={() => handleTabChange("events")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "events" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Calendar className={`w-4 h-4 shrink-0 ${activeTab === "events" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Events & Workshops</span>
                </button>

                <button
                  onClick={() => handleTabChange("books")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "books" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <BookOpen className={`w-4 h-4 shrink-0 ${activeTab === "books" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Book Showcase</span>
                </button>

                <button
                  onClick={() => handleTabChange("media")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "media" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Video className={`w-4 h-4 shrink-0 ${activeTab === "media" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Media Showcase</span>
                </button>

                <button
                  onClick={() => handleTabChange("editions")}
                  className={`w-full flex items-center text-left gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "editions" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Archive className={`w-4 h-4 shrink-0 ${activeTab === "editions" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Magazine (Digital Editions)</span>
                </button>

                <button
                  onClick={() => handleTabChange("reviews")}
                  className={`w-full flex items-center text-left gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "reviews" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <MessageSquare className={`w-4 h-4 shrink-0 ${activeTab === "reviews" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Reader Reviews (Homepage)</span>
                </button>

                {/* <button
                  onClick={() => handleTabChange("notifications")}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "notifications" || activeTab === "logs" ? "bg-[#040706] text-white shadow-xs" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <ScrollText className={`w-4 h-4 shrink-0 ${activeTab === "notifications" || activeTab === "logs" ? "text-emerald-400" : "text-gray-400"}`} />
                  <span>Activity Audit Logs</span>
                </button> */}
              </>
            )}
          </nav>
        </div>

        {/* User Info & Footer */}
        <div className="pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0 overflow-hidden border border-gray-200">
                {user?.avatarUrl ? (
                  <img
                    src={formatAssetUrl(user.avatarUrl)}
                    alt={user?.name || "User avatar"}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <span>{(user?.name || user?.email || "A")[0].toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 truncate">{user?.name || user?.email?.split("@")[0] || "User"}</p>
                <span className="text-[10px] text-gray-500 font-semibold uppercase">{user?.role || "GUEST"}</span>
              </div>
            </div>
          </div>

          <Link href="/">
            <Button
              variant="secondary"
              size="sm"
              icon={<ArrowLeft className="w-3.5 h-3.5" />}
              iconPosition="left"
              className="w-full border border-gray-300 shadow-xs cursor-pointer"
            >
              Return to Website
            </Button>
          </Link>
        </div>
      </aside>

      {/* Main Content Area (Right Side Tab) */}
      <main ref={mainRef} className="w-full flex-1 min-w-0 h-full overflow-y-auto p-4 sm:p-6 lg:p-10 text-left focus:outline-none">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Global Feedback Banner */}
          {feedbackMessage && (
            <div className="mb-6 bg-emerald-500 text-white px-5 py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-md animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{feedbackMessage}</span>
              </div>
              <button onClick={() => setFeedbackMessage(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dynamic Section Header */}
          <div className="space-y-2 mb-8 pb-6 border-b border-gray-200/60">
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-950 tracking-tight">
                {activeTab === "queue" && "Pending Review Queue"}
                {activeTab === "student-verifications" && "Student Scholarship Pass Approvals"}
                {activeTab === "subscriptions" && "Subscription & Pass Management"}
                {activeTab === "emagazine" && "Magazine Collection"}
                {activeTab === "reports" && "Reported Content Moderation"}
                {activeTab === "catalog" && "Published Content Catalog"}
                {activeTab === "authors" && "User Roster"}
                {activeTab === "categories" && "Categories & Taxonomy"}
                {(activeTab === "notifications" || activeTab === "logs") && "Editorial Audit Logs & Activity Stream"}
                {activeTab === "settings" && "Home Page Editor's Note"}
                {activeTab === "communities" && "Community Moderation & Management"}
                {activeTab === "events" && "Events & Workshops Management"}
                {activeTab === "books" && "Book Showcase Management"}
                {activeTab === "media" && "Media Showcase Management"}
                {activeTab === "editions" && "Previous Editions (Flipbook Archive)"}
                {activeTab === "reviews" && "Reader Reviews & Comments"}
              </h1>

              {/* Quick Action Button */}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => {
                  fetchDashboardData(activeTab, currentPage, searchQuery, emagazineSubTab, mediaCategoryFilter);
                  fetchPendingReportsCount();
                }}
                className="border border-gray-300 shadow-xs cursor-pointer shrink-0"
              >
                Refresh Data
              </Button>
            </div>

            <p className="text-xs sm:text-sm text-gray-500 font-medium leading-relaxed max-w-3xl">
              {activeTab === "queue" && "Review pending author submissions and approve or reject content."}
              {activeTab === "student-verifications" && "Review uploaded student ID cards, verify credentials, and approve 100% free digital passes for students."}
              {activeTab === "subscriptions" && "Monitor active digital subscribers, student scholarship passes, revenue metrics, and grant or revoke access."}
              {activeTab === "emagazine" && "Curated submissions for AKAM Magazine editions."}
              {activeTab === "reports" && "Investigate reader flag reports submitted against published content and comments."}
              {activeTab === "catalog" && "Browse all active works (articles, Visual Art, videos) currently published on AKAM Digital."}
              {activeTab === "authors" && "Manage all registered platform users, writers, and role permissions."}
              {activeTab === "categories" && "Manage platform category taxonomy and genre classifications."}
              {(activeTab === "notifications" || activeTab === "logs") && "Immutable audit trail and real-time event stream tracking submissions, approvals, rejections, content disputes, student scholarship reviews, and user subscriptions."}
              {activeTab === "settings" && "Update the featured Editor's Note title and message displayed on the main homepage."}
              {activeTab === "communities" && "Moderate community posts and comments, lock threads, pin posts, and inspect community rosters."}
              {activeTab === "events" && "Manage upcoming reading sessions, discussions, workshops, and past archives."}
              {activeTab === "books" && "Manage books, print editions, and showcase listings."}
              {activeTab === "media" && "Manage YouTube video interviews and podcast media links."}
              {activeTab === "editions" && "Upload and publish monthly digital issue PDFs."}
              {activeTab === "reviews" && "Curate reader comments and feature select reviews on the main website homepage."}
            </p>
          </div>

          {/* Moderator Restricted Section */}
          {user?.role === "MODERATOR" && !["reports", "communities"].includes(activeTab) && (
            <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-xs text-center max-w-lg mx-auto my-12">
              <div className="w-12 h-12 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Moderation Access Only</h3>
              <p className="text-xs text-gray-500 mb-6">
                Your role provides access to Reported Content and Community Moderation.
              </p>
              <div className="flex justify-center gap-3">
                <Button variant="primary" size="sm" onClick={() => handleTabChange("reports")}>
                  Reported Content
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleTabChange("communities")}>
                  Community Moderation
                </Button>
              </div>
            </div>
          )}

          {/* TAB 1: PENDING QUEUE */}
          {activeTab === "queue" && user?.role !== "MODERATOR" && (() => {
            const filteredPendingStories = pendingStories.filter((s) => {
              if (queueTypeFilter === "ALL") return true;
              if (queueTypeFilter === "STORY") return !s.submissionType || s.submissionType === "STORY";
              return s.submissionType === queueTypeFilter;
            });

            const articlesCount = pendingStories.filter((s) => !s.submissionType || s.submissionType === "STORY").length;
            const paintingsCount = pendingStories.filter((s) => s.submissionType === "PAINTING").length;
            const videosCount = pendingStories.filter((s) => s.submissionType === "VIDEO").length;

            return (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-[24px] border border-gray-200/80 shadow-xs">
                  <div className="relative max-w-md w-full">
                    <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search pending queue by title, category or author..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs"
                    />
                  </div>

                  {/* Submission Type Filter Pills */}
                  <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-2xl overflow-x-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => setQueueTypeFilter("ALL")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        queueTypeFilter === "ALL"
                          ? "bg-white text-gray-950 shadow-xs"
                          : "text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      <span>All Submissions</span>
                      <span className="bg-gray-200 text-gray-700 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                        {pendingStories.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQueueTypeFilter("STORY")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        queueTypeFilter === "STORY"
                          ? "bg-white text-gray-950 shadow-xs"
                          : "text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 text-gray-700" />
                      <span>Articles</span>
                      <span className="bg-gray-200 text-gray-700 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                        {articlesCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQueueTypeFilter("PAINTING")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        queueTypeFilter === "PAINTING"
                          ? "bg-white text-purple-900 shadow-xs"
                          : "text-gray-500 hover:text-purple-900"
                      }`}
                    >
                      <Palette className="w-3.5 h-3.5 text-purple-600" />
                      <span>Visual Arts</span>
                      <span className="bg-purple-100 text-purple-800 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                        {paintingsCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQueueTypeFilter("VIDEO")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        queueTypeFilter === "VIDEO"
                          ? "bg-white text-blue-900 shadow-xs"
                          : "text-gray-500 hover:text-blue-900"
                      }`}
                    >
                      <Video className="w-3.5 h-3.5 text-blue-600" />
                      <span>Videos</span>
                      <span className="bg-blue-100 text-blue-800 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                        {videosCount}
                      </span>
                    </button>
                  </div>
                </div>

                {loading ? (
                  <div className="py-20 flex justify-center items-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black"></div>
                  </div>
                ) : filteredPendingStories.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-[28px] border border-gray-200 p-8 shadow-xs">
                    <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
                    <h3 className="text-xl font-bold text-gray-900 mb-1">Queue Clean & Up to Date!</h3>
                    <p className="text-sm text-gray-500">
                      {queueTypeFilter !== "ALL"
                        ? `There are no pending ${queueTypeFilter === "PAINTING" ? "visual arts works" : queueTypeFilter === "VIDEO" ? "videos" : "articles"} matching your search criteria.`
                        : "There are no pending submissions matching your search criteria."}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 lg1:grid-cols-4 gap-4 sm:gap-5">
                      {filteredPendingStories.map((story) => (
                        <div
                          key={story.id}
                          className="flex flex-col bg-white border border-gray-200/80 rounded-[20px] p-3.5 hover:shadow-lg transition-all duration-300 group/card shadow-xs min-w-0 overflow-hidden"
                        >
                          {/* Story Cover */}
                          <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-gray-100 mb-3 shadow-xs">
                            {story.coverImageUrl ? (
                              <Image
                                src={story.coverImageUrl}
                                alt={story.title || "Story Cover"}
                                fill
                                unoptimized
                                className="object-cover object-top group-hover/card:scale-[1.03] transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-gray-50 via-gray-100 to-emerald-50/40 p-4 text-center">
                                {story.submissionType === "PAINTING" ? (
                                  <Palette className="w-8 h-8 text-purple-400" />
                                ) : story.submissionType === "VIDEO" ? (
                                  <Video className="w-8 h-8 text-blue-400" />
                                ) : (
                                  <FileText className="w-8 h-8 text-gray-400/60" />
                                )}
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                  {story.submissionType === "PAINTING" ? "Visual Arts Artwork" : story.submissionType === "VIDEO" ? "Video Feature" : "No Cover Image"}
                                </span>
                              </div>
                            )}
                            <div className="absolute top-2 left-2 right-2 z-10 flex items-center gap-1 flex-wrap">
                              <span className="bg-[#E4F953] text-[#040706] font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center leading-none">
                                PENDING
                              </span>
                              {story.submissionType === "PAINTING" ? (
                                <span className="bg-purple-600/95 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 leading-none">
                                  <Palette className="w-3 h-3 shrink-0" /> Visual Arts
                                </span>
                              ) : story.submissionType === "VIDEO" ? (
                                <span className="bg-blue-600/95 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 leading-none">
                                  <Video className="w-3 h-3 shrink-0" /> Video
                                </span>
                              ) : (
                                <span className="bg-gray-900/90 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 leading-none">
                                  <FileText className="w-3 h-3 shrink-0" /> Article
                                </span>
                              )}
                              {story.submissionType !== "PAINTING" && story.submissionType !== "VIDEO" && story.category && (
                                <span className="bg-black/75 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center leading-none">
                                  {story.category}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex-1 flex flex-col justify-between space-y-4 min-w-0">
                            <div className="min-w-0">
                              <div className="flex items-center flex-wrap gap-1.5 mb-2">
                                {story.submissionType === "PAINTING" ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-lg">
                                    <Palette className="w-3 h-3" /> Visual Arts
                                  </span>
                                ) : story.submissionType === "VIDEO" ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                                    <Video className="w-3 h-3" /> Video Feature
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-lg">
                                    <FileText className="w-3 h-3" /> Article
                                  </span>
                                )}
                                {story.submissionType !== "PAINTING" && story.submissionType !== "VIDEO" && story.category && (
                                  <span className="text-[10px] font-semibold text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-lg">
                                    {story.category}
                                  </span>
                                )}
                              </div>

                              <h3 className="text-base font-bold text-gray-950 tracking-tight leading-snug line-clamp-2 break-words group-hover/card:text-emerald-700 transition-colors">
                                {story.title}
                              </h3>
                              <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                <span className="truncate">By {story.authorName || story.authorEmail}</span>
                              </p>
                            </div>

                            {/* Action Bar */}
                            <div className="pt-3 border-t border-gray-100 grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedStory(story)}
                                className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-white hover:bg-gray-100 border border-gray-300 text-gray-900 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                title="Review submission"
                              >
                                <Eye className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReview(story.id, "APPROVED_EMAGAZINE")}
                                className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                title="Approve for Magazine Collection (stores offline for digital edition)"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-purple-200 shrink-0" />
                                <span className="truncate">Magazine</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReview(story.id, "APPROVED")}
                                className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-gray-950 hover:bg-black text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                title="Approve & Publish to Public Web Catalog"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span>Publish</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectingStory(story)}
                                className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                title="Reject submission"
                              >
                                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <PaginationFooter meta={queueMeta} onPageChange={handlePageChange} />
                  </>
                )}
              </div>
            );
          })()}

          {/* TAB: E-MAGAZINE COLLECTION */}
          {activeTab === "emagazine" && (
            <div className="space-y-6 font-poppins">
              {/* Category Pills & Search */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-[24px] border border-gray-200/80 shadow-xs">
                {/* Two Categories: Magazine Pending & Magazine Published */}
                <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-1.5 p-1 bg-gray-100 rounded-2xl w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleEmagazineSubTabChange("PENDING")}
                    className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      emagazineSubTab === "PENDING"
                        ? "bg-white text-gray-950 shadow-xs"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span className="truncate">Magazine Pending</span>
                    <span className="ml-1 bg-purple-100 text-purple-700 text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full font-extrabold shrink-0">
                      {emagazinePendingCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEmagazineSubTabChange("PUBLISHED")}
                    className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      emagazineSubTab === "PUBLISHED"
                        ? "bg-white text-gray-950 shadow-xs"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Magazine Published</span>
                    <span className="ml-1 bg-emerald-100 text-emerald-700 text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full font-extrabold shrink-0">
                      {emagazinePublishedCount}
                    </span>
                  </button>
                </div>

                {/* Server-Side Search */}
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder={`Search ${emagazineSubTab === "PENDING" ? "pending" : "published"} magazine works...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="py-20 flex justify-center items-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black"></div>
                </div>
              ) : emagazineStories.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-[28px] border border-gray-200 p-8 shadow-xs">
                  <BookOpen className="w-12 h-12 mx-auto text-purple-500 mb-3" />
                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    {searchQuery
                      ? `No Matching ${emagazineSubTab === "PENDING" ? "Pending" : "Published"} Works`
                      : emagazineSubTab === "PENDING"
                      ? "No Pending Magazine Submissions"
                      : "No Published Magazine Submissions"}
                  </h3>
                  <p className="text-sm text-gray-500 max-w-md mx-auto">
                    {searchQuery
                      ? `No ${emagazineSubTab.toLowerCase()} magazine works matched "${searchQuery}". Try adjusting your search term.`
                      : emagazineSubTab === "PENDING"
                      ? "Submissions approved for the AKAM Magazine from the review queue will appear here waiting for publication."
                      : "Works published in the AKAM Magazine edition will appear here."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 lg1:grid-cols-4 gap-4 sm:gap-5">
                    {emagazineStories.map((story) => (
                      <div
                        key={story.id}
                        className="flex flex-col bg-white border border-gray-200/80 rounded-[20px] p-3.5 hover:shadow-lg transition-all duration-300 group/card shadow-xs min-w-0 overflow-hidden"
                      >
                        {/* Story Cover */}
                        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-gray-100 mb-3 shadow-xs">
                          {story.coverImageUrl ? (
                            <Image
                              src={story.coverImageUrl}
                              alt={story.title || "Story Cover"}
                              fill
                              unoptimized
                              className="object-cover object-top group-hover/card:scale-[1.03] transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-gray-50 via-gray-100 to-purple-50/40 p-4 text-center">
                              {story.submissionType === "PAINTING" ? (
                                <Palette className="w-8 h-8 text-purple-400" />
                              ) : story.submissionType === "VIDEO" ? (
                                <Video className="w-8 h-8 text-blue-400" />
                              ) : (
                                <FileText className="w-8 h-8 text-gray-400/60" />
                              )}
                              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                {story.submissionType === "PAINTING" ? "Visual Arts Artwork" : story.submissionType === "VIDEO" ? "Video Feature" : "No Cover Image"}
                              </span>
                            </div>
                          )}
                          <div className="absolute top-2 left-2 right-2 z-10 flex items-center gap-1 flex-wrap">
                            <span
                              className={`font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center leading-none ${
                                story.status === "PUBLISHED_EMAGAZINE"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-[#E4F953] text-[#040706]"
                              }`}
                            >
                              {story.status === "PUBLISHED_EMAGAZINE"
                                ? "PUBLISHED IN MAGAZINE"
                                : "MAGAZINE PENDING"}
                            </span>
                            {story.submissionType === "PAINTING" ? (
                              <span className="bg-purple-600/95 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 leading-none">
                                <Palette className="w-3 h-3 shrink-0" /> Visual Arts
                              </span>
                            ) : story.submissionType === "VIDEO" ? (
                              <span className="bg-blue-600/95 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 leading-none">
                                <Video className="w-3 h-3 shrink-0" /> Video
                              </span>
                            ) : (
                              <span className="bg-gray-900/90 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center gap-1 leading-none">
                                <FileText className="w-3 h-3 shrink-0" /> Article
                              </span>
                            )}
                            {story.submissionType !== "PAINTING" && story.submissionType !== "VIDEO" && story.category && (
                              <span className="bg-black/75 backdrop-blur-xs text-white font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded-lg shadow-xs inline-flex items-center leading-none">
                                {story.category}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-between space-y-4 min-w-0">
                          <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-1.5 mb-2">
                              {story.submissionType === "PAINTING" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-lg">
                                  <Palette className="w-3 h-3" /> Visual Arts
                                </span>
                              ) : story.submissionType === "VIDEO" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                                  <Video className="w-3 h-3" /> Video Feature
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-lg">
                                  <FileText className="w-3 h-3" /> Article
                                </span>
                              )}
                              {story.submissionType !== "PAINTING" && story.submissionType !== "VIDEO" && story.category && (
                                <span className="text-[10px] font-semibold text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-lg">
                                  {story.category}
                                </span>
                              )}
                            </div>

                            <h3 className="text-base font-bold text-gray-950 tracking-tight leading-snug line-clamp-2 break-words group-hover/card:text-emerald-700 transition-colors">
                              {story.title}
                            </h3>
                            <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="truncate">By {story.authorName || story.authorEmail}</span>
                            </p>
                          </div>

                          {/* Action Bar */}
                          <div className="pt-3 border-t border-gray-100 grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedStory(story)}
                              className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-white hover:bg-gray-100 border border-gray-300 text-gray-900 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                              title="Preview story"
                            >
                              <Eye className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                              <span>View</span>
                            </button>

                            {story.status === "PUBLISHED_EMAGAZINE" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Move "${story.title}" back to Magazine Pending?`)) {
                                    handleReview(story.id, "APPROVED_EMAGAZINE");
                                  }
                                }}
                                className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                title="Move back to Magazine Pending"
                              >
                                <Undo className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span className="truncate">Unpublish</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleReview(story.id, "PENDING")}
                                  className="w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                  title="Return to Review Queue"
                                >
                                  <Undo className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                  <span className="truncate">Return</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm(`Publish "${story.title}" to the official AKAM Magazine edition?`)) {
                                      handleReview(story.id, "PUBLISHED_EMAGAZINE");
                                    }
                                  }}
                                  className="col-span-2 w-full inline-flex items-center justify-center gap-1 py-2 px-2 bg-[#E4F953] hover:bg-[#d5ea44] text-[#040706] text-xs font-bold rounded-xl transition-all cursor-pointer shadow-2xs active:scale-95"
                                  title="Publish to official Magazine edition"
                                >
                                  <BookOpen className="w-3.5 h-3.5 text-[#040706] shrink-0" />
                                  <span className="truncate">Publish</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <PaginationFooter meta={emagazineMeta} onPageChange={handlePageChange} />
                </>
              )}
            </div>
          )}

          {/* TAB: REPORTED CONTENT */}
          {activeTab === "reports" && (
            <div className="space-y-6 font-poppins">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-950">Content Moderation & Flagged Reports</h3>
                  <p className="text-xs text-gray-500">Review user complaints, copyright flags, and content violations.</p>
                </div>

                {/* Filter Controls */}
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={reportStatusFilter}
                    onChange={(e) => {
                      setReportStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-white border border-gray-200 text-gray-900 text-xs font-semibold rounded-xl px-3.5 py-2.5 outline-none focus:border-black shadow-xs cursor-pointer"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="DISPUTED">Under Dispute (Hidden)</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="DISMISSED">Dismissed</option>
                  </select>

                  <select
                    value={reportTypeFilter}
                    onChange={(e) => {
                      setReportTypeFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-white border border-gray-200 text-gray-900 text-xs font-semibold rounded-xl px-3.5 py-2.5 outline-none focus:border-black shadow-xs cursor-pointer"
                  >
                    <option value="ALL">All Report Types</option>
                    <option value="STORY">Works Reports</option>
                    <option value="COMMENT">Comment Reports</option>
                  </select>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative max-w-md w-full">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search reports by title, comment, email, reason..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs"
                />
              </div>

              {loading ? (
                <div className="py-20 flex justify-center items-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black"></div>
                </div>
              ) : reportsList.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-[28px] border border-gray-200 p-8 shadow-xs">
                  <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
                  <h3 className="text-xl font-bold text-gray-900 mb-1">No Reported Content!</h3>
                  <p className="text-sm text-gray-500">There are currently no flagged works or user reports matching your filter criteria.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {reportsList.map((report) => {
                      const daysLeft = report.disputeExpiresAt
                        ? Math.max(0, Math.ceil((new Date(report.disputeExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
                        : null;

                      return (
                        <div
                          key={report.id}
                          className={`bg-white border rounded-xl p-5 flex flex-col md:flex-row md:items-start justify-between gap-6 transition-all ${
                            report.status === "DISPUTED"
                              ? "border-amber-300 bg-amber-50/20 shadow-xs"
                              : "border-gray-200"
                          }`}
                        >
                          <div className="flex-1 space-y-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                                  report.status === "PENDING"
                                    ? "bg-rose-100 text-rose-700 border border-rose-200"
                                    : report.status === "DISPUTED"
                                      ? "bg-amber-100 text-amber-900 border border-amber-300 font-extrabold"
                                      : report.status === "RESOLVED"
                                        ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                        : "bg-gray-100 text-gray-700 border border-gray-200"
                                }`}
                              >
                                {report.status === "DISPUTED" ? "Under Dispute (Hidden)" : report.status}
                              </span>

                              <span
                                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                                  report.commentId
                                    ? "bg-purple-100 text-purple-700 border border-purple-200"
                                    : "bg-blue-100 text-blue-700 border border-blue-200"
                                }`}
                              >
                                {report.commentId ? "Comment Report" : "Works Report"}
                              </span>

                              <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                                Reason: {report.reason}
                              </span>

                              <span className="text-xs text-gray-400 font-medium">
                                Reported on {new Date(report.createdAt).toLocaleDateString()}
                              </span>
                            </div>

                            {/* Flagged Comment Preview */}
                            {report.commentContent && (
                              <div className="p-3 bg-rose-50/60 border-l-4 border-rose-500 rounded-r-xl text-xs">
                                <span className="font-bold text-rose-700 text-[10px] uppercase tracking-wider block mb-0.5">
                                  Flagged Comment Content:
                                </span>
                                <p className="italic text-gray-800 font-medium leading-relaxed">"{report.commentContent}"</p>
                              </div>
                            )}

                            <div>
                              <h4 className="text-sm font-bold text-gray-950">
                                Target Work:{" "}
                                <Link href={`/works/${report.storySlug || report.storyId}`} className="text-black underline hover:text-gray-700">
                                  {report.storyTitle || report.storyId}
                                </Link>
                              </h4>
                              <p className="text-xs text-gray-500 mt-0.5">
                                Reported by: <span className="font-semibold text-gray-800">{report.reporterName || report.reporterEmail}</span>
                              </p>
                              {report.details && (
                                <div className="mt-2 text-xs text-gray-600 border-l-2 border-gray-300 pl-3 py-0.5 italic">"{report.details}"</div>
                              )}
                            </div>

                            {/* Active Dispute Information & Author Response Preview (Works Only) */}
                            {!report.commentId && report.status === "DISPUTED" && (
                              <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl text-xs space-y-2.5">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                  <span className="font-bold text-amber-950 text-[11px] flex items-center gap-1.5">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>Work is Hidden (Active Dispute Investigation)</span>
                                  </span>
                                  {daysLeft !== null && (
                                    <span className="text-[10px] font-bold text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-full">
                                      {daysLeft > 0 ? `${daysLeft} days remaining for response` : "30-day window expired"}
                                    </span>
                                  )}
                                </div>

                                {report.editorialNote && (
                                  <p className="text-gray-700 text-xs">
                                    <span className="font-semibold text-gray-900">Editorial Note:</span> {report.editorialNote}
                                  </p>
                                )}

                                {report.authorResponse ? (
                                  <div className="p-3 bg-white border border-emerald-200 rounded-xl space-y-1">
                                    <div className="flex items-center justify-between text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                                      <span className="flex items-center gap-1">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" /> Author Response Provided:
                                      </span>
                                      {report.authorRespondedAt && (
                                        <span className="text-gray-400 font-normal">
                                          {new Date(report.authorRespondedAt).toLocaleDateString()}
                                        </span>
                                      )}
                                    </div>
                                    <p className="italic text-gray-900 font-medium leading-relaxed">"{report.authorResponse}"</p>
                                  </div>
                                ) : (
                                  <div className="text-[11px] text-amber-800 font-medium flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>Waiting for author response. If no response is submitted within 30 days, work auto-unpublishes.</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Standardized Action Buttons (Uniform Sizing: h-9 px-3.5 rounded-full text-xs font-semibold) */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100">
                            {report.commentId ? (
                              <>
                                <Link href={`/works/${report.storySlug || report.storyId}#comments-section`}>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={<Eye className="w-3.5 h-3.5" />}
                                    className="h-9 px-3.5 text-xs font-semibold rounded-full border border-gray-300 hover:bg-gray-100 shadow-xs cursor-pointer"
                                  >
                                    View Comment
                                  </Button>
                                </Link>

                                {report.status === "PENDING" && (
                                  <>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      icon={<Trash2 className="w-3.5 h-3.5" />}
                                      onClick={() => handleDeleteCommentFromReport(report.commentId!, report.id)}
                                      className="h-9 px-3.5 text-xs text-rose-600 border border-rose-200 hover:bg-rose-50 font-semibold rounded-full shadow-xs cursor-pointer"
                                    >
                                      Delete Comment
                                    </Button>

                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => handleUpdateReportStatus(report.id, "DISMISSED")}
                                      className="h-9 px-3.5 text-xs font-semibold rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100 shadow-xs cursor-pointer"
                                    >
                                      Dismiss
                                    </Button>
                                  </>
                                )}
                              </>
                            ) : (
                              <>
                                <Link href={`/works/${report.storySlug || report.storyId}`}>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={<Eye className="w-3.5 h-3.5" />}
                                    className="h-9 px-3.5 text-xs font-semibold rounded-full border border-gray-300 hover:bg-gray-100 shadow-xs cursor-pointer"
                                  >
                                    View Work
                                  </Button>
                                </Link>

                                {/* Pending Work Report Actions */}
                                {report.status === "PENDING" && report.storyId && (
                                  <>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      icon={<AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                                      onClick={() => {
                                        setDisputeModalReport(report);
                                        setDisputeEditorialReason("");
                                        setDisputeActionError(null);
                                      }}
                                      className="h-9 px-3.5 text-xs font-semibold text-amber-800 border border-amber-300 bg-amber-50/50 hover:bg-amber-100 rounded-full shadow-xs cursor-pointer"
                                    >
                                      Mark Disputed (Hide Work)
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      icon={<Trash2 className="w-3.5 h-3.5" />}
                                      onClick={() => handleDeleteStory(report.storyId!)}
                                      className="h-9 px-3.5 text-xs text-rose-600 border border-rose-200 hover:bg-rose-50 font-semibold rounded-full shadow-xs cursor-pointer"
                                    >
                                      Delete Work
                                    </Button>

                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => handleUpdateReportStatus(report.id, "DISMISSED")}
                                      className="h-9 px-3.5 text-xs font-semibold rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100 shadow-xs cursor-pointer"
                                    >
                                      Dismiss
                                    </Button>
                                  </>
                                )}

                                {/* Actions for Disputed Work Reports */}
                                {report.status === "DISPUTED" && report.storyId && (
                                  <>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                                      onClick={() => {
                                        if (confirm("Restore this work and publish it back to the catalog?")) {
                                          handleUpdateReportStatus(report.id, "RESOLVED", "RESTORE");
                                        }
                                      }}
                                      className="h-9 px-3.5 text-xs font-semibold text-emerald-800 border border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100 rounded-full shadow-xs cursor-pointer"
                                    >
                                      Restore Work
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      icon={<EyeOff className="w-3.5 h-3.5 text-orange-600" />}
                                      onClick={() => {
                                        if (confirm("Permanently unpublish this work following dispute resolution?")) {
                                          handleUpdateReportStatus(report.id, "RESOLVED", "UNPUBLISH");
                                        }
                                      }}
                                      className="h-9 px-3.5 text-xs font-semibold text-orange-800 border border-orange-300 bg-orange-50/50 hover:bg-orange-100 rounded-full shadow-xs cursor-pointer"
                                    >
                                      Unpublish Work
                                    </Button>

                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => handleUpdateReportStatus(report.id, "DISMISSED")}
                                      className="h-9 px-3.5 text-xs font-semibold rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100 shadow-xs cursor-pointer"
                                    >
                                      Dismiss
                                    </Button>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <PaginationFooter meta={reportsMeta} onPageChange={handlePageChange} />
                </>
              )}
            </div>
          )}

          {/* TAB: CONTACT INQUIRIES */}
          {activeTab === "inquiries" && (
            <div className="space-y-6 font-poppins">
              {/* Header / Filter Toolbar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-5 rounded-[24px] border border-gray-200/80 shadow-xs">
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search inquiries by name, email, subject or message..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs"
                  />
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <select
                    value={inquiryStatusFilter}
                    onChange={(e) => {
                      setInquiryStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold text-gray-700 outline-none focus:border-black shadow-xs cursor-pointer"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="DISMISSED">Dismissed</option>
                  </select>
                </div>
              </div>

              {inquiriesList.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-[28px] p-12 text-center text-gray-400 font-medium">
                  No contact form inquiries found.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Master Inbox List (5 cols) */}
                  <div className="lg:col-span-5 space-y-3">
                    {inquiriesList.map((inq) => {
                      const isSelected = selectedInquiry?.id === inq.id;
                      return (
                        <button
                          key={inq.id}
                          onClick={() => setSelectedInquiry(inq)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                            isSelected
                              ? "bg-white border-black shadow-md ring-1 ring-black/5"
                              : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/80 shadow-xs"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-gray-950 text-xs truncate">{inq.name}</span>
                            <span
                              className={`font-bold text-[9px] uppercase px-2 py-0.5 rounded-lg shrink-0 ${
                                inq.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : inq.status === "RESOLVED"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {inq.status}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md truncate">
                              {inq.subject || "General Inquiry"}
                            </span>
                            <span className="text-[10px] text-gray-400 shrink-0">{formatDateTime(inq.createdAt)}</span>
                          </div>

                          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{inq.message || "No message content."}</p>
                        </button>
                      );
                    })}

                    <PaginationFooter meta={inquiriesMeta} onPageChange={handlePageChange} />
                  </div>

                  {/* Detail View Panel (7 cols) */}
                  <div className="lg:col-span-7 bg-white border border-gray-200 rounded-[28px] p-6 sm:p-8 shadow-xs lg:sticky lg:top-6 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
                    {selectedInquiry ? (
                      <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-gray-100">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-base shrink-0">
                              {selectedInquiry.name ? selectedInquiry.name[0].toUpperCase() : "C"}
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-gray-950">{selectedInquiry.name}</h3>
                              <p className="text-xs text-gray-500">
                                <a href={`mailto:${selectedInquiry.email}`} className="hover:underline text-emerald-700 font-medium">
                                  {selectedInquiry.email}
                                </a>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px] uppercase px-3 py-1 rounded-xl">
                              {selectedInquiry.subject || "General Inquiry"}
                            </span>
                            <span
                              className={`font-bold text-[10px] uppercase px-3 py-1 rounded-xl ${
                                selectedInquiry.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : selectedInquiry.status === "RESOLVED"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {selectedInquiry.status}
                            </span>
                          </div>
                        </div>

                        {/* Meta stats */}
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                            <span className="text-gray-400 block text-[10px] font-medium uppercase tracking-wider">Submitted On</span>
                            <span className="font-semibold text-gray-900">{formatDateTime(selectedInquiry.createdAt)}</span>
                          </div>
                          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                            <span className="text-gray-400 block text-[10px] font-medium uppercase tracking-wider">Contact Phone</span>
                            {selectedInquiry.phone ? (
                              <a
                                href={`tel:${selectedInquiry.phone.replace(/\s+/g, "")}`}
                                className="font-semibold text-gray-900 underline hover:text-black"
                              >
                                {selectedInquiry.phone}
                              </a>
                            ) : (
                              <span className="text-gray-400 italic">Not provided</span>
                            )}
                          </div>
                        </div>

                        {/* Message Body */}
                        <div>
                          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Inquiry Message</h4>
                          <div className="p-5 bg-gray-50 border border-gray-200 rounded-2xl text-xs sm:text-sm text-gray-900 leading-relaxed font-normal whitespace-pre-wrap min-h-[160px]">
                            {selectedInquiry.message || "No message content provided."}
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100">
                          <a
                            href={`mailto:${selectedInquiry.email}?subject=RE: ${encodeURIComponent(selectedInquiry.subject || "AKAM Inquiry")}`}
                            className="px-4 py-2 bg-black text-white hover:bg-gray-800 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
                          >
                            <Mail className="w-4 h-4" /> Reply via Email
                          </a>

                          <div className="flex items-center gap-2">
                            {selectedInquiry.status !== "RESOLVED" && (
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                                onClick={async () => {
                                  await handleUpdateInquiryStatus(selectedInquiry.id, "RESOLVED");
                                  setSelectedInquiry((prev) => (prev ? { ...prev, status: "RESOLVED" } : null));
                                }}
                                className="text-xs font-semibold border-emerald-300 text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                              >
                                Mark Resolved
                              </Button>
                            )}
                            {selectedInquiry.status !== "DISMISSED" && (
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={<XCircle className="w-3.5 h-3.5 text-gray-500" />}
                                onClick={async () => {
                                  await handleUpdateInquiryStatus(selectedInquiry.id, "DISMISSED");
                                  setSelectedInquiry((prev) => (prev ? { ...prev, status: "DISMISSED" } : null));
                                }}
                                className="text-xs font-semibold border-gray-200 text-gray-600 hover:bg-gray-100 cursor-pointer"
                              >
                                Dismiss
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-16 text-center text-gray-400 font-medium space-y-2">
                        <Mail className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm font-semibold text-gray-700">Select an inquiry from the list</p>
                        <p className="text-xs text-gray-400">Click any contact inquiry on the left to read its full message and respond.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PUBLISHED CATALOG */}
          {activeTab === "catalog" && (
            <div className="space-y-6 font-poppins">
              {/* Top Controls: Search, Status Badges, Medium Filter, Category Filter, Sort Order */}
              <div className="bg-white border border-gray-200 rounded-[28px] p-5 shadow-xs space-y-4">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                  {/* Search Bar */}
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search catalog by title, author name, keyword..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black focus:bg-white transition-all shadow-xs"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Publication Status Filter Tabs (Accurate Server Counts!) */}
                  <div className="flex items-center gap-1.5 bg-gray-100 p-1.5 rounded-2xl shrink-0 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setCatalogStatusFilter("ALL")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        catalogStatusFilter === "ALL"
                          ? "bg-[#040706] text-white shadow-xs"
                          : "text-gray-600 hover:text-gray-950"
                      }`}
                    >
                      All Works ({catalogCounts.all})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogStatusFilter("APPROVED")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        catalogStatusFilter === "APPROVED"
                          ? "bg-[#040706] text-white shadow-xs"
                          : "text-gray-600 hover:text-gray-950"
                      }`}
                    >
                      Published ({catalogCounts.published})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogStatusFilter("UNPUBLISHED")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        catalogStatusFilter === "UNPUBLISHED"
                          ? "bg-[#040706] text-white shadow-xs"
                          : "text-gray-600 hover:text-gray-950"
                      }`}
                    >
                      Unpublished ({catalogCounts.unpublished})
                    </button>
                  </div>
                </div>

                {/* Second Row of Filters: Medium Format, Category, Sort Order, Reset */}
                <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Format / Medium Dropdown */}
                    <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 shadow-xs">
                      <span className="text-[11px] font-semibold text-gray-500 whitespace-nowrap">Format:</span>
                      <select
                        value={catalogTypeFilter}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setCatalogTypeFilter(val);
                          if (val !== "STORY") {
                            setCatalogCategoryFilter("ALL");
                          }
                        }}
                        className="bg-transparent text-xs font-bold text-gray-900 outline-none cursor-pointer"
                      >
                        <option value="ALL">All Formats</option>
                        <option value="STORY">Articles</option>
                        <option value="PAINTING">Visual Arts</option>
                        <option value="VIDEO">Videos</option>
                      </select>
                    </div>

                    {/* Category Dropdown (Only visible when Articles format is selected) */}
                    {catalogTypeFilter === "STORY" && (
                      <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 shadow-xs animate-in fade-in duration-150">
                        <span className="text-[11px] font-semibold text-gray-500 whitespace-nowrap">Category:</span>
                        <select
                          value={catalogCategoryFilter}
                          onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                          className="bg-transparent text-xs font-bold text-gray-900 outline-none cursor-pointer max-w-[150px] truncate"
                        >
                          <option value="ALL">All Categories</option>
                          {allPlatformCategories.map((cat) => (
                            <option key={cat.id} value={cat.name}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Sort Order Dropdown */}
                    <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 shadow-xs">
                      <span className="text-[11px] font-semibold text-gray-500 whitespace-nowrap">Sort:</span>
                      <select
                        value={catalogSortBy}
                        onChange={(e) => setCatalogSortBy(e.target.value as any)}
                        className="bg-transparent text-xs font-bold text-gray-900 outline-none cursor-pointer"
                      >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                      </select>
                    </div>

                    {/* Active Filters Clear Button */}
                    {(catalogStatusFilter !== "ALL" || catalogTypeFilter !== "ALL" || catalogCategoryFilter !== "ALL" || catalogSortBy !== "newest" || searchQuery.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCatalogStatusFilter("ALL");
                          setCatalogTypeFilter("ALL");
                          setCatalogCategoryFilter("ALL");
                          setCatalogSortBy("newest");
                          setSearchQuery("");
                        }}
                        className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:underline px-2 py-1 cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Reset Filters
                      </button>
                    )}
                  </div>

                  {/* Total loaded vs total count */}
                  <div className="text-xs font-medium text-gray-500">
                    Showing <strong className="text-gray-950 font-bold">{allStories.length}</strong> of{" "}
                    <strong className="text-gray-950 font-bold">{catalogMeta.total}</strong> works
                  </div>
                </div>
              </div>

              {/* Mobile Card List View (< 640px) */}
              <div className="block sm:hidden space-y-4">
                {allStories.map((s) => (
                  <div key={s.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-gray-900 text-sm leading-snug">{s.title}</h3>
                        {s.submissionType !== "PAINTING" && s.submissionType !== "VIDEO" && s.category && (
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mt-0.5 block">Category: {s.category}</span>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {s.submissionType === "PAINTING" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-lg">
                              <Palette className="w-3 h-3" /> Visual Arts
                            </span>
                          ) : s.submissionType === "VIDEO" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                              <Video className="w-3 h-3" /> Video
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-600 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-lg">
                              <FileText className="w-3 h-3" /> Article
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleFeaturedStory(s.id)}
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                              s.isFeatured
                                ? "bg-[#E4F953] text-[#040706] border-[#cce42e] shadow-xs"
                                : "bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200"
                            }`}
                            title={s.isFeatured ? "Featured on Homepage" : "Click to feature"}
                          >
                            <Star className={`w-3 h-3 ${s.isFeatured ? "fill-[#040706]" : ""}`} />
                            <span>{s.isFeatured ? "Featured" : "Feature"}</span>
                          </button>
                        </div>
                      </div>
                      {s.status === "UNPUBLISHED" ? (
                        <span className="bg-amber-100 text-amber-800 font-bold text-[10px] uppercase px-2.5 py-1 rounded-xl shrink-0 shadow-xs border border-amber-200">
                          UNPUBLISHED
                        </span>
                      ) : (
                        <span className="bg-[#E4F953] text-[#040706] font-bold text-[10px] uppercase px-2.5 py-1 rounded-xl shrink-0 shadow-xs">
                          {s.status === "APPROVED" ? "PUBLISHED" : s.status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 flex items-center justify-between">
                      <span>
                        Author: <strong className="text-gray-700">{s.authorName || s.authorEmail}</strong>
                      </span>
                      <span>{new Date(s.createdAt).toLocaleDateString()}</span>
                    </p>
                    <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedStory(s)}
                        className="flex-1 justify-center border border-gray-300 text-xs py-2 cursor-pointer"
                      >
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loadingEditStoryId === s.id}
                        onClick={() => handleOpenEditCatalogWork(s)}
                        className="flex-1 justify-center text-xs py-2 text-blue-700 border-blue-300 hover:bg-blue-50 font-semibold cursor-pointer"
                      >
                        {loadingEditStoryId === s.id ? "..." : "Edit"}
                      </Button>
                      {s.status === "UNPUBLISHED" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handlePublishStory(s.id)}
                          className="flex-1 justify-center text-xs py-2 text-emerald-700 border-emerald-300 hover:bg-emerald-50 font-semibold cursor-pointer"
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleUnpublishStory(s.id, s.title)}
                          className="flex-1 justify-center text-xs py-2 text-amber-700 border-amber-300 hover:bg-amber-50 font-semibold cursor-pointer"
                        >
                          Unpublish
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteStory(s.id)}
                        className="flex-1 justify-center text-xs py-2 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View (>= 640px) */}
              <div className="hidden sm:block bg-white border border-gray-200 rounded-[28px] overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                        <th className="py-4 px-6">Title</th>
                        <th className="py-4 px-6">Type</th>
                        <th className="py-4 px-6">Category</th>
                        <th className="py-4 px-6">Author</th>
                        <th className="py-4 px-6 text-center">Featured</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6">Created Date</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-800">
                      {allStories.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-gray-400 font-medium">
                            No published works found matching the selected filter criteria.
                          </td>
                        </tr>
                      ) : (
                        allStories.map((s) => (
                          <tr key={s.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="py-4 px-6 font-semibold text-gray-900">{s.title}</td>
                            <td className="py-4 px-6 whitespace-nowrap">
                              {s.submissionType === "PAINTING" ? (
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-xl">
                                  <Palette className="w-3 h-3" /> Visual Arts
                                </span>
                              ) : s.submissionType === "VIDEO" ? (
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-xl">
                                  <Video className="w-3 h-3" /> Video
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-xl">
                                  <FileText className="w-3 h-3" /> Article
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-gray-600 font-medium">
                              {s.submissionType === "PAINTING" || s.submissionType === "VIDEO" ? "—" : (s.category || "General")}
                            </td>
                            <td className="py-4 px-6 text-gray-600">{s.authorName || s.authorEmail}</td>
                            <td className="py-4 px-6 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleToggleFeaturedStory(s.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                  s.isFeatured
                                    ? "bg-[#E4F953] text-[#040706] border-[#cce42e] shadow-xs hover:bg-[#d8ed3e]"
                                    : "bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100 hover:text-gray-700"
                                }`}
                                title={s.isFeatured ? "Featured on Homepage (Click to unfeature)" : "Click to feature on Homepage"}
                              >
                                <Star className={`w-3.5 h-3.5 ${s.isFeatured ? "fill-[#040706]" : ""}`} />
                                <span>{s.isFeatured ? "Featured" : "Feature"}</span>
                              </button>
                            </td>
                            <td className="py-4 px-6">
                              {s.status === "UNPUBLISHED" ? (
                                <span className="bg-amber-100 text-amber-800 font-bold text-[10px] uppercase px-3 py-1 rounded-xl border border-amber-200">
                                  UNPUBLISHED
                                </span>
                              ) : (
                                <span className="bg-[#E4F953] text-[#040706] font-bold text-[10px] uppercase px-3 py-1 rounded-xl">
                                  {s.status === "APPROVED" ? "PUBLISHED" : s.status}
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-gray-500">{new Date(s.createdAt).toLocaleDateString()}</td>
                            <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setSelectedStory(s)}
                                className="border border-gray-300 text-xs px-3 py-1 cursor-pointer"
                              >
                                View
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={loadingEditStoryId === s.id}
                                onClick={() => handleOpenEditCatalogWork(s)}
                                className="text-xs px-3 py-1 text-blue-700 border-blue-300 hover:bg-blue-50 font-semibold cursor-pointer"
                              >
                                {loadingEditStoryId === s.id ? "Loading..." : "Edit"}
                              </Button>
                              {s.status === "UNPUBLISHED" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handlePublishStory(s.id)}
                                  className="text-xs px-3 py-1 text-emerald-700 border-emerald-300 hover:bg-emerald-50 font-semibold cursor-pointer"
                                >
                                  Publish
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUnpublishStory(s.id, s.title)}
                                  className="text-xs px-3 py-1 text-amber-700 border-amber-300 hover:bg-amber-50 font-semibold cursor-pointer"
                                >
                                  Unpublish
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteStory(s.id)}
                                className="text-xs px-3 py-1 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer"
                              >
                                Delete
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Infinite Scroll Sentinel & Loading Indicator */}
              <div ref={catalogSentinelRef} className="h-6" />

              {catalogLoadingMore && (
                <div className="py-6 flex justify-center items-center gap-2 text-xs font-semibold text-gray-600">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#040706]"></div>
                  <span>Loading more catalog works...</span>
                </div>
              )}

              {catalogMeta.page >= catalogMeta.totalPages && allStories.length > 0 && (
                <p className="text-center text-xs font-medium text-gray-400 py-4">
                  You have viewed all {catalogMeta.total} works in this catalog selection.
                </p>
              )}
            </div>
          )}

          {/* TAB 3: USER & AUTHOR ROSTER */}
          {activeTab === "authors" && (
            <div className="space-y-6 font-poppins">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search user roster by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs"
                  />
                </div>

                <div className="flex items-center gap-3 flex-wrap justify-between sm:justify-end">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={<UserPlus className="w-4 h-4" />}
                    iconPosition="left"
                    onClick={() => setRegisterAuthorModalOpen(true)}
                    className="shadow-xs text-xs font-semibold px-4 py-2.5 cursor-pointer"
                  >
                    + Register New Author
                  </Button>

                  <span className="text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-4 py-2.5 rounded-2xl shadow-xs">
                    Total Registered Users: {authorsMeta.total || allUsers.length}
                  </span>
                </div>
              </div>

              {/* Mobile Card List View (< 640px) */}
              <div className="block sm:hidden space-y-3.5">
                {allUsers.map((u) => (
                  <div key={u.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-10 h-10 rounded-full overflow-hidden bg-gray-900 text-white flex items-center justify-center font-bold text-xs shrink-0 border border-gray-200 shadow-2xs">
                          {u.avatarUrl ? (
                            <Image src={u.avatarUrl} alt="Avatar" fill className="object-cover" unoptimized />
                          ) : (
                            <span>{(u.name || u.email)[0].toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-gray-950 text-sm truncate">{u.name || "No name set"}</h4>
                          <p className="text-xs text-gray-500 truncate">{u.email}</p>
                        </div>
                      </div>
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className={`font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-xl outline-none cursor-pointer shadow-xs shrink-0 border ${
                          u.role === "ADMIN"
                            ? "bg-rose-100 text-rose-800 border-rose-300"
                            : u.role === "EDITOR"
                              ? "bg-amber-100 text-amber-800 border-amber-300"
                              : u.role === "MODERATOR"
                                ? "bg-sky-100 text-sky-800 border-sky-300"
                                : u.role === "AUTHOR"
                                  ? "bg-[#E4F953] text-[#040706] border-lime-400"
                                  : "bg-gray-100 text-gray-700 border-gray-300"
                        }`}
                      >
                        <option value="READER">READER</option>
                        <option value="AUTHOR">AUTHOR</option>
                        <option value="EDITOR">EDITOR</option>
                        <option value="MODERATOR">MODERATOR</option>
                      </select>
                    </div>

                    {/* Status & Priority Badges */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {u.isShadowBanned ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                          Inactive
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          Active
                        </span>
                      )}
                      {u.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <Sparkles className="w-2.5 h-2.5 fill-amber-500 text-amber-600" /> Featured
                        </span>
                      )}
                      {u.role === "AUTHOR" && typeof u.sortOrder === "number" && u.sortOrder > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                          Priority #{u.sortOrder}
                        </span>
                      )}
                      {u.phone && (
                        <span className="text-[11px] text-gray-500 font-medium ml-auto inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-gray-400" /> {u.phone}
                        </span>
                      )}
                    </div>

                    {/* Mobile Action Buttons */}
                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        icon={<Eye className="w-3.5 h-3.5" />}
                        iconPosition="left"
                        onClick={() => {
                          setViewingAuthorDetails(u);
                          setModalPriorityInput(u.sortOrder ?? 0);
                          setAuthorDetailsModalOpen(true);
                        }}
                        className="h-8 px-3 text-xs font-semibold rounded-full border border-gray-300 shadow-xs cursor-pointer"
                      >
                        Manage
                      </Button>

                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={() => handleOpenEditAuthor(u)}
                          title="Edit"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 shadow-xs cursor-pointer transition-all"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-gray-600" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDeleteAuthor(u)}
                          title="Delete"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 shadow-xs cursor-pointer transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Streamlined Table View (>= 640px) */}
              <div className="hidden sm:block bg-white border border-gray-200 rounded-[28px] overflow-hidden shadow-xs">
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider whitespace-nowrap">
                        <th className="py-3.5 px-5">User / Author</th>
                        <th className="py-3.5 px-5">
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentPage(1);
                              if (authorSortField !== "role") {
                                setAuthorSortField("role");
                                setAuthorSortOrder("asc");
                              } else if (authorSortOrder === "asc") {
                                setAuthorSortOrder("desc");
                              } else {
                                setAuthorSortField(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 hover:text-gray-900 transition-colors uppercase font-semibold text-gray-500 cursor-pointer group select-none"
                            title="Sort by Role Tier"
                          >
                            <span>Role Tier</span>
                            {authorSortField === "role" ? (
                              authorSortOrder === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-gray-950 font-bold" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-gray-950 font-bold" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-700" />
                            )}
                          </button>
                        </th>
                        <th className="py-3.5 px-5">
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentPage(1);
                              if (authorSortField !== "status") {
                                setAuthorSortField("status");
                                setAuthorSortOrder("asc");
                              } else if (authorSortOrder === "asc") {
                                setAuthorSortOrder("desc");
                              } else {
                                setAuthorSortField(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 hover:text-gray-900 transition-colors uppercase font-semibold text-gray-500 cursor-pointer group select-none"
                            title="Sort by Status"
                          >
                            <span>Status</span>
                            {authorSortField === "status" ? (
                              authorSortOrder === "asc" ? (
                                <ArrowUp className="w-3.5 h-3.5 text-gray-950 font-bold" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-gray-950 font-bold" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-700" />
                            )}
                          </button>
                        </th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-800">
                      {allUsers.map((u) => (
                        <tr key={u.id} className={`hover:bg-gray-50/80 transition-colors ${u.isShadowBanned ? "bg-rose-50/30" : ""}`}>
                          {/* User Info */}
                          <td className="py-3.5 px-5 font-semibold text-gray-900">
                            <div className="flex items-center gap-3">
                              <div className="relative w-9 h-9 rounded-full overflow-hidden bg-gray-900 text-white flex items-center justify-center font-bold text-xs shrink-0 border border-gray-200 shadow-2xs">
                                {u.avatarUrl ? (
                                  <Image src={u.avatarUrl} alt="Avatar" fill className="object-cover" unoptimized />
                                ) : (
                                  <span>{(u.name || u.email)[0].toUpperCase()}</span>
                                )}
                              </div>
                              <div className="flex flex-col min-w-0 max-w-[200px] sm:max-w-[240px]">
                                <span className="truncate font-bold text-gray-950 text-xs sm:text-sm">{u.name || "No name set"}</span>
                                <span className="truncate text-[11px] text-gray-500 font-normal">{u.email}</span>
                              </div>
                            </div>
                          </td>

                          {/* Role Tier */}
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value)}
                              className={`font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-xl border outline-none cursor-pointer shadow-xs transition-all ${
                                u.role === "ADMIN"
                                  ? "bg-rose-100 text-rose-800 border-rose-300"
                                  : u.role === "EDITOR"
                                    ? "bg-amber-100 text-amber-800 border-amber-300"
                                    : u.role === "MODERATOR"
                                      ? "bg-sky-100 text-sky-800 border-sky-300"
                                      : u.role === "AUTHOR"
                                        ? "bg-[#E4F953] text-[#040706] border-lime-400"
                                        : "bg-gray-100 text-gray-700 border-gray-300"
                              }`}
                            >
                              <option value="READER">READER</option>
                              <option value="AUTHOR">AUTHOR</option>
                              <option value="EDITOR">EDITOR</option>
                              <option value="MODERATOR">MODERATOR</option>
                            </select>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {u.isShadowBanned ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                                  Inactive
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                  Active
                                </span>
                              )}
                              {u.isFeatured && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  <Sparkles className="w-2.5 h-2.5 fill-amber-500 text-amber-600" /> Featured
                                </span>
                              )}
                              {u.role === "AUTHOR" && typeof u.sortOrder === "number" && u.sortOrder > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                                  #{u.sortOrder}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={<Eye className="w-3.5 h-3.5" />}
                                iconPosition="left"
                                onClick={() => {
                                  setViewingAuthorDetails(u);
                                  setModalPriorityInput(u.sortOrder ?? 0);
                                  setAuthorDetailsModalOpen(true);
                                }}
                                className="h-8 px-3 text-xs font-semibold rounded-full border border-gray-300 shadow-xs cursor-pointer"
                              >
                                Details
                              </Button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditAuthor(u)}
                                title="Edit Profile"
                                className="w-8 h-8 rounded-full text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-200 transition-all cursor-pointer shadow-xs inline-flex items-center justify-center"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-gray-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDeleteAuthor(u)}
                                title="Delete Account"
                                className="w-8 h-8 rounded-full text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer shadow-xs inline-flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <PaginationFooter meta={authorsMeta} onPageChange={handlePageChange} />
            </div>
          )}

          {/* TAB 4: CATEGORY MANAGEMENT */}
          {activeTab === "categories" && (
            <div className="space-y-6">
              {/* Search Bar */}
              <div className="relative max-w-md w-full">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search categories by name or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Add Category Card */}
              <div className="bg-white border border-gray-200 rounded-[28px] p-6 shadow-xs">
                <h3 className="text-lg font-bold text-gray-950 mb-1">Add New Platform Category</h3>
                <p className="text-xs text-gray-500 mb-6">Create editorial taxonomy labels used across content submissions (articles, paintings, videos) and homepage filtering.</p>

                <form onSubmit={handleAddCategory} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Category Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Science & Fiction"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Short Description</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Brief genre note..."
                        value={newCatDesc}
                        onChange={(e) => setNewCatDesc(e.target.value)}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black"
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        className="shrink-0 cursor-pointer shadow-xs"
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Existing Categories Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {categoriesList.map((cat) => (
                  <div key={cat.id} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-gray-300 transition-colors">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="bg-[#E4F953] text-[#040706] font-bold text-[10px] uppercase px-2.5 py-1 rounded-lg shadow-2xs">
                          {cat.name}
                        </span>
                        {cat.workCount !== undefined && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${
                              cat.workCount > 0
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-gray-50 text-gray-400 border-gray-200"
                            }`}
                            title={`${cat.workCount} published works in catalog`}
                          >
                            {cat.workCount} {cat.workCount === 1 ? "work" : "works"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed mt-2 line-clamp-3">
                        {cat.description || "No description provided."}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400 font-medium">
                      <span className="text-[10px] text-gray-400">Taxonomy Active</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Delete Category"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <PaginationFooter meta={categoriesMeta} onPageChange={handlePageChange} />
            </div>
          )}

          {/* TAB 5: EDITORIAL AUDIT LOGS */}
          {(activeTab === "notifications" || activeTab === "logs") && (
            <div className="space-y-6 font-poppins">
              {/* Top Overview Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
                <div className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Audit Events</p>
                    <p className="text-2xl font-bold text-gray-950 mt-1">
                      {auditLogsStats.totalEvents || auditLogsMeta?.total || notificationsList.length}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                    <ScrollText className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Editorial Actions</p>
                    <p className="text-2xl font-bold text-gray-950 mt-1">
                      {auditLogsStats.editorialCount ?? 0}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600">
                    <FileText className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Submissions & Queue</p>
                    <p className="text-2xl font-bold text-gray-950 mt-1">
                      {auditLogsStats.submissionsCount}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                    <Layers className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Moderation & Safety</p>
                    <p className="text-2xl font-bold text-gray-950 mt-1">
                      {auditLogsStats.moderationCount}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Scholar Passes & Subs</p>
                    <p className="text-2xl font-bold text-gray-950 mt-1">
                      {auditLogsStats.studentPassCount + auditLogsStats.subscriptionsCount}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Audit Stream Main Card */}
              <div className="bg-white border border-gray-200 rounded-[28px] p-6 sm:p-8 shadow-xs space-y-6">
                {/* Header & Global Actions */}
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-gray-100">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-xl font-bold text-gray-950">System & Editorial Activity Logs</h3>
                      <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        AUDIT TRAIL
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Immutable record of all editorial decisions, content submissions, reviews, moderation actions, and user administration.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<Download className="w-3.5 h-3.5" />}
                      iconPosition="left"
                      onClick={handleExportAuditLogs}
                      className="text-xs font-semibold border border-gray-300 shadow-xs cursor-pointer"
                    >
                      Export CSV
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<RefreshCw className="w-3.5 h-3.5" />}
                      iconPosition="left"
                      onClick={() => fetchDashboardData("notifications", currentPage)}
                      className="text-xs font-semibold border border-gray-300 shadow-xs cursor-pointer"
                    >
                      Refresh
                    </Button>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  {/* Category Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                    {[
                      { id: "ALL", label: "All Activity" },
                      { id: "EDITORIAL", label: "Editorial Actions" },
                      { id: "SUBMISSIONS", label: "Submissions" },
                      { id: "APPROVALS", label: "Approvals & E-Mag" },
                      { id: "REJECTIONS", label: "Rejections" },
                      { id: "MODERATION", label: "Moderation" },
                      { id: "STUDENT_PASS", label: "Student Passes" },
                      { id: "SUBSCRIPTIONS", label: "Subscriptions" },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setAuditCategoryFilter(cat.id);
                          // Trigger immediate reload
                          apiFetch(
                            `${API_BASE_URL}/notifications/audit-logs?page=1&limit=15${
                              cat.id !== "ALL" ? `&category=${cat.id}` : ""
                            }${auditSearchQuery ? `&search=${encodeURIComponent(auditSearchQuery)}` : ""}`
                          ).then(async (res) => {
                            if (res.ok) {
                              const json = await res.json();
                              setNotificationsList(json.data || []);
                              if (json.meta) setAuditLogsMeta(json.meta);
                              if (json.stats) setAuditLogsStats(json.stats);
                            }
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                          auditCategoryFilter === cat.id
                            ? "bg-black text-white shadow-xs"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full md:w-72 shrink-0">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search by user, article or event..."
                      value={auditSearchQuery}
                      onChange={(e) => setAuditSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          fetchDashboardData("notifications", 1, auditSearchQuery);
                        }
                      }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-8 pr-8 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-400 transition"
                    />
                    {auditSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuditSearchQuery("");
                          fetchDashboardData("notifications", 1, "");
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Audit Stream Logs List */}
                {notificationsList.length === 0 ? (
                  <div className="py-14 text-center text-gray-400 border border-dashed border-gray-200 rounded-2xl">
                    <ScrollText className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                    <p className="text-base font-semibold text-gray-700">No Audit Events Found</p>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                      {auditSearchQuery || auditCategoryFilter !== "ALL"
                        ? "No audit records matched your search query or selected category filter."
                        : "Editorial actions, author submissions, approvals, and reports will appear in this real-time audit stream."}
                    </p>
                    {(auditSearchQuery || auditCategoryFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuditSearchQuery("");
                          setAuditCategoryFilter("ALL");
                          fetchDashboardData("notifications", 1, "");
                        }}
                        className="mt-4 px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-semibold cursor-pointer transition"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notificationsList.map((item) => {
                      const isStorySubmit = item.type === "STORY_SUBMITTED";
                      const isStoryApproved = item.type === "STORY_APPROVED";
                      const isEmagApproved = item.type === "STORY_APPROVED_EMAGAZINE";
                      const isEmagPublished = item.type === "STORY_PUBLISHED_EMAGAZINE";
                      const isRejected = item.type === "STORY_REJECTED" || item.type === "CONTENT_REMOVED";
                      const isModeration = item.type === "CONTENT_REPORTED" || item.type === "CONTENT_DISPUTED";
                      const isStudentPass =
                        item.type === "STUDENT_APPLICATION_SUBMITTED" ||
                        item.type === "STUDENT_APPLICATION_APPROVED" ||
                        item.type === "STUDENT_APPLICATION_REJECTED" ||
                        item.type === "STUDENT_PASS_GRANTED" ||
                        item.message?.includes("Student Scholar Pass");
                      const isSubscription = item.type === "SUBSCRIPTION_GRANTED" || item.type === "SUBSCRIPTION_CANCELLED";
                      const isEditorial =
                        item.type?.startsWith("BOOK_") ||
                        item.type?.startsWith("EDITION_") ||
                        item.type?.startsWith("MEDIA_") ||
                        item.type?.startsWith("EVENT_") ||
                        item.type?.startsWith("CATEGORY_") ||
                        item.type?.startsWith("REVIEW_") ||
                        item.type?.startsWith("USER_") ||
                        item.type?.startsWith("AUTHOR_") ||
                        item.type?.startsWith("COMMUNITY_") ||
                        item.type?.startsWith("EDITORS_NOTE_") ||
                        item.type?.startsWith("INQUIRY_") ||
                        item.category === "EDITORIAL";

                      return (
                        <div
                          key={item.id}
                          className="p-4 sm:p-5 rounded-2xl border border-gray-200/80 bg-white hover:bg-gray-50/70 hover:border-gray-300 transition-all shadow-2xs flex flex-col sm:flex-row items-start justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 w-full">
                            {/* Icon Indicator Badge */}
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-xs ${
                                isStorySubmit
                                  ? "bg-amber-100 text-amber-700 border border-amber-200/80"
                                  : isStoryApproved
                                    ? "bg-emerald-100 text-emerald-700 border border-emerald-200/80"
                                    : isEmagApproved || isEmagPublished
                                      ? "bg-purple-100 text-purple-700 border border-purple-200/80"
                                      : isStudentPass
                                        ? "bg-cyan-100 text-cyan-800 border border-cyan-200/80"
                                        : isSubscription
                                          ? "bg-indigo-100 text-indigo-700 border border-indigo-200/80"
                                          : isModeration
                                            ? "bg-amber-100 text-amber-800 border border-amber-300/80"
                                            : isRejected
                                              ? "bg-rose-100 text-rose-700 border border-rose-200/80"
                                              : isEditorial
                                                ? "bg-teal-100 text-teal-700 border border-teal-200/80"
                                                : "bg-gray-100 text-gray-700 border border-gray-200"
                              }`}
                            >
                              {isEmagApproved || isEmagPublished ? (
                                <BookOpen className="w-5 h-5" />
                              ) : isStudentPass ? (
                                <GraduationCap className="w-5 h-5" />
                              ) : isSubscription ? (
                                <CreditCard className="w-5 h-5" />
                              ) : isModeration ? (
                                <Flag className="w-5 h-5" />
                              ) : isStoryApproved ? (
                                <CheckCircle2 className="w-5 h-5" />
                              ) : isRejected ? (
                                <XCircle className="w-5 h-5" />
                              ) : isEditorial ? (
                                <FileText className="w-5 h-5" />
                              ) : (
                                <ScrollText className="w-5 h-5" />
                              )}
                            </div>

                            {/* Main Body */}
                            <div className="space-y-1.5 min-w-0 flex-1">
                              {/* Event Header Badges */}
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                                    isStorySubmit
                                      ? "bg-amber-100/80 text-amber-800"
                                      : isStoryApproved
                                        ? "bg-emerald-100/80 text-emerald-800"
                                        : isEmagApproved || isEmagPublished
                                          ? "bg-purple-100/80 text-purple-800"
                                          : isStudentPass
                                            ? "bg-cyan-100/80 text-cyan-900"
                                            : isSubscription
                                              ? "bg-indigo-100/80 text-indigo-900"
                                              : isModeration
                                                ? "bg-rose-100/80 text-rose-900"
                                                : isRejected
                                                  ? "bg-rose-100/80 text-rose-900"
                                                  : isEditorial
                                                    ? "bg-teal-100/80 text-teal-900"
                                                    : "bg-gray-200 text-gray-800"
                                  }`}
                                >
                                  {item.type.replace(/_/g, " ").replace(/\bSTORY\b/g, "ARTICLE")}
                                </span>

                                <span className="text-[11px] text-gray-400 font-medium">
                                  {new Date(item.createdAt).toLocaleString("en-IN", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                    hour12: true,
                                  })}
                                </span>
                              </div>

                              {/* Message */}
                              <p className="text-xs sm:text-sm font-semibold text-gray-900 leading-snug break-words">
                                {(item.message || "").replace(/\bStories\b/g, "Articles").replace(/\bstories\b/g, "articles").replace(/\bStory\b/g, "Article").replace(/\bstory\b/g, "article").replace(/\bSTORY\b/g, "ARTICLE")}
                              </p>

                              {/* Associated Entity Details (Actor / Target User / Story) */}
                              <div className="flex items-center gap-2 flex-wrap pt-0.5 text-[11px] text-gray-600">
                                {(item.actorName || item.actorEmail) && (
                                  <span className="inline-flex items-center gap-1.5 bg-blue-50/80 border border-blue-200/80 rounded-md px-2 py-0.5 text-blue-900 font-medium">
                                    <User className="w-3 h-3 text-blue-600" />
                                    <span>Actor:</span>
                                    <span className="font-semibold">{item.actorName || item.actorEmail}</span>
                                    {item.actorRole && (
                                      <span className="bg-blue-200/70 text-blue-800 text-[9px] font-bold px-1 rounded">
                                        {item.actorRole}
                                      </span>
                                    )}
                                  </span>
                                )}

                                {item.targetUserName && (
                                  <span className="inline-flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-md px-2 py-0.5 text-gray-700">
                                    <span className="text-gray-500">Target:</span>
                                    <span className="font-semibold text-gray-900">{item.targetUserName}</span>
                                    {item.targetUserEmail && (
                                      <span className="text-gray-400">({item.targetUserEmail})</span>
                                    )}
                                    {item.targetUserRole && (
                                      <span className="bg-gray-200 text-gray-700 text-[9px] font-bold px-1 rounded">
                                        {item.targetUserRole}
                                      </span>
                                    )}
                                  </span>
                                )}

                                {item.storyTitle && (
                                  <span className="inline-flex items-center gap-1 bg-purple-50/70 border border-purple-200/80 rounded-md px-2 py-0.5 text-purple-900">
                                    <span className="text-purple-600 font-medium">Work:</span>
                                    <span className="font-semibold">"{item.storyTitle}"</span>
                                    {item.submissionType && (
                                      <span className="text-[9px] font-medium text-purple-600">[{item.submissionType?.toUpperCase() === "STORY" ? "ARTICLE" : item.submissionType}]</span>
                                    )}
                                  </span>
                                )}

                                {item.entityType && (
                                  <span className="inline-flex items-center gap-1 bg-gray-100 border border-gray-200/70 rounded-md px-1.5 py-0.5 text-[10px] text-gray-600 font-medium uppercase tracking-wider">
                                    {item.entityType.toUpperCase() === "STORY" ? "ARTICLE" : item.entityType}
                                  </span>
                                )}
                              </div>

                              {/* Action Link Shortcuts */}
                              <div className="flex items-center gap-3 pt-1 flex-wrap">
                                {isStudentPass && (
                                  <Link
                                    href="/editorial?tab=subscriptions&subTab=verifications&page=1"
                                    onClick={() => handleTabChange("subscriptions")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline"
                                  >
                                    Review Student Pass Queue →
                                  </Link>
                                )}

                                {isModeration && (
                                  <Link
                                    href="/editorial?tab=reports&page=1"
                                    onClick={() => handleTabChange("reports")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 hover:text-rose-900 hover:underline"
                                  >
                                    Inspect Moderation Queue →
                                  </Link>
                                )}

                                {isStorySubmit && (
                                  <Link
                                    href="/editorial?tab=queue&page=1"
                                    onClick={() => handleTabChange("queue")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-900 hover:underline"
                                  >
                                    Inspect in Review Queue →
                                  </Link>
                                )}

                                {item.storySlug && (isStoryApproved || isEmagPublished) && (
                                  <Link
                                    href={`/works/${item.storySlug}`}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 hover:underline"
                                  >
                                    View Live Work <ExternalLink className="w-3 h-3" />
                                  </Link>
                                )}

                                {item.type?.startsWith("BOOK_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("books")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Books Showcase →
                                  </button>
                                )}

                                {item.type?.startsWith("EDITION_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("editions")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Editions Archive →
                                  </button>
                                )}

                                {item.type?.startsWith("MEDIA_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("media")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Media Showcase →
                                  </button>
                                )}

                                {item.type?.startsWith("EVENT_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("events")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Events & Workshops →
                                  </button>
                                )}

                                {item.type?.startsWith("CATEGORY_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("categories")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Categories →
                                  </button>
                                )}

                                {item.type?.startsWith("REVIEW_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("reviews")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Reviews →
                                  </button>
                                )}

                                {(item.type?.startsWith("USER_") || item.type?.startsWith("AUTHOR_")) && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("authors")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to User Roster →
                                  </button>
                                )}

                                {item.type?.startsWith("COMMUNITY_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("communities")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Community Moderation →
                                  </button>
                                )}

                                {item.type?.startsWith("INQUIRY_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("inquiries")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Contact Inquiries →
                                  </button>
                                )}

                                {item.type?.startsWith("EDITORS_NOTE_") && (
                                  <button
                                    type="button"
                                    onClick={() => handleTabChange("editors-note")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                                  >
                                    Go to Editor's Note →
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Item Actions */}
                          <span className="text-[10px] font-mono text-gray-400 bg-gray-100/80 px-2 py-1 rounded-lg shrink-0 self-end sm:self-center border border-gray-200/60">
                            #{item.id.slice(0, 8)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Audit Pagination Footer */}
                {auditLogsMeta && (
                  <PaginationFooter meta={auditLogsMeta!} onPageChange={handlePageChange} />
                )}
              </div>
            </div>
          )}

          {/* TAB 6: HOME PAGE EDITOR'S NOTE */}
          {(activeTab === "settings" || activeTab === "editors-note") && (
            <div className="space-y-6 font-poppins">
              {/* Editor's Note Management Card */}
              <div className="bg-white border border-gray-200 rounded-[28px] p-6 sm:p-8 shadow-xs">
                <div className="flex items-center gap-3.5 mb-2">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center font-bold text-emerald-800 text-lg shadow-xs">
                    <FileText className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-950">Home Page Editor's Note</h3>
                    <p className="text-xs text-gray-500">Edit the featured Editor's Note title and message displayed on the main homepage.</p>
                  </div>
                </div>

                <form onSubmit={handleSaveEditorsNote} className="space-y-4 max-w-2xl mt-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Editor's Note Title</label>
                    <input
                      type="text"
                      required
                      value={editorsNoteTitle}
                      onChange={(e) => setEditorsNoteTitle(e.target.value)}
                      placeholder="e.g. Editor's Note"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Note Content / Message</label>
                    <textarea
                      required
                      rows={5}
                      value={editorsNoteContent}
                      onChange={(e) => setEditorsNoteContent(e.target.value)}
                      placeholder="Write the monthly editorial note to readers..."
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black leading-relaxed shadow-xs"
                    />
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={savingSettings}
                      className="px-6 py-2.5 text-xs font-semibold cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {savingSettings ? "Saving Changes..." : "Save Editor's Note"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 8: COMMUNITY MODERATION */}
          {activeTab === "communities" && (
            <div className="space-y-6 font-poppins">
              {/* Subtab Toggle Header */}
              <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
                <button
                  onClick={() => setCommSubTab("reports")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    commSubTab === "reports" ? "bg-black text-white shadow-xs" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  Flagged Community Queue ({commReportsMeta.total})
                </button>
                <button
                  onClick={() => setCommSubTab("communities")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    commSubTab === "communities" ? "bg-black text-white shadow-xs" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  Active Communities Roster ({communitiesList.length})
                </button>
              </div>

              {/* Subtab 1: Community Flagged Queue */}
              {commSubTab === "reports" && (
                <div className="space-y-4">
                  {loading ? (
                    <div className="py-20 flex justify-center items-center">
                      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black"></div>
                    </div>
                  ) : commReportsList.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-[28px] border border-gray-200 p-8 shadow-xs">
                      <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
                      <h3 className="text-lg font-bold text-gray-900 mb-1">Community Queue Clean!</h3>
                      <p className="text-xs text-gray-500">There are no flagged community posts or comments requiring moderation.</p>
                    </div>
                  ) : (
                    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-gray-700">
                          <thead className="bg-gray-50 text-[10px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-200">
                            <tr>
                              <th className="px-4 py-3">Reported Item</th>
                              <th className="px-4 py-3">Reporter</th>
                              <th className="px-4 py-3">Reason / Details</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3 text-right">Moderation Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {commReportsList.map((item) => (
                              <tr key={item.id} className="hover:bg-gray-50/60 transition-colors">
                                <td className="px-4 py-3 max-w-xs">
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 inline-block mb-1">
                                    {item.postId ? "POST" : "COMMENT"}
                                  </span>
                                  <p className="font-semibold text-gray-900 line-clamp-2">
                                    {item.postTitle || item.commentBody || "Community Content"}
                                  </p>
                                </td>
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-gray-900">{item.reporterName || "User"}</p>
                                  <p className="text-[10px] text-gray-500">{item.reporterEmail}</p>
                                </td>
                                <td className="px-4 py-3 max-w-xs">
                                  <p className="font-semibold text-rose-600">{item.reason}</p>
                                  {item.details && <p className="text-[10px] text-gray-500 line-clamp-1">{item.details}</p>}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      item.status === "PENDING"
                                        ? "bg-amber-100 text-amber-800"
                                        : item.status === "ACTIONED"
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                    {item.postId && (
                                      <>
                                        <button
                                          onClick={() => handleLockPost(item.postId)}
                                          className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-bold"
                                          title="Lock Thread"
                                        >
                                          Lock
                                        </button>
                                        <button
                                          onClick={() => handlePinPost(item.postId)}
                                          className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[10px] font-bold"
                                          title="Pin Post"
                                        >
                                          Pin
                                        </button>
                                        <button
                                          onClick={() => handleRemoveCommPost(item.postId)}
                                          className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg text-[10px] font-bold"
                                          title="Remove Post"
                                        >
                                          Remove Post
                                        </button>
                                      </>
                                    )}
                                    {item.commentId && (
                                      <button
                                        onClick={() => handleRemoveCommComment(item.commentId)}
                                        className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg text-[10px] font-bold"
                                        title="Soft Remove Comment"
                                      >
                                        Remove Comment
                                      </button>
                                    )}
                                    {item.status === "PENDING" && (
                                      <button
                                        onClick={() => handleUpdateCommReportStatus(item.id, "ACTIONED")}
                                        className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-700"
                                      >
                                        Resolve
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <PaginationFooter meta={commReportsMeta} onPageChange={(p) => handlePageChange(p)} />
                    </div>
                  )}
                </div>
              )}

              {/* Subtab 2: Communities Roster */}
              {commSubTab === "communities" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">All Platform Communities ({communitiesList.length})</h4>
                      <p className="text-xs text-gray-500">Manage spaces, members, posts, and visibility.</p>
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      icon={<Plus className="w-4 h-4" />}
                      iconPosition="left"
                      onClick={handleOpenAddCommunity}
                      className="text-xs font-semibold cursor-pointer shadow-xs self-start sm:self-auto"
                    >
                      Add Community
                    </Button>
                  </div>

                  {/* Search & Status Filters */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={commSearchFilter}
                        onChange={(e) => setCommSearchFilter(e.target.value)}
                        placeholder="Search communities..."
                        className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-8 py-2 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black"
                      />
                      {commSearchFilter && (
                        <button
                          type="button"
                          onClick={() => setCommSearchFilter("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                          aria-label="Clear community search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(["ALL", "ACTIVE", "INACTIVE"] as const).map((statusKey) => (
                        <button
                          key={statusKey}
                          type="button"
                          onClick={() => setCommStatusFilter(statusKey)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                            commStatusFilter === statusKey
                              ? "bg-black text-white"
                              : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-100"
                          }`}
                        >
                          {statusKey === "ALL" ? "All" : statusKey === "ACTIVE" ? "Active" : "Inactive"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(() => {
                    const filteredComms = communitiesList.filter((comm) => {
                      const matchesStatus =
                        commStatusFilter === "ALL" ||
                        (commStatusFilter === "ACTIVE" ? comm.isActive !== false : comm.isActive === false);
                      const q = commSearchFilter.trim().toLowerCase();
                      const matchesQuery =
                        !q ||
                        (comm.name || "").toLowerCase().includes(q) ||
                        (comm.slug || "").toLowerCase().includes(q) ||
                        (comm.description || "").toLowerCase().includes(q);
                      return matchesStatus && matchesQuery;
                    });
                    if (filteredComms.length === 0) {
                      return (
                        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">
                          No communities match the current filter.
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredComms.map((comm) => (
                          <div key={comm.id} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between min-w-0">
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-xs shrink-0"
                                    style={{ backgroundColor: comm.color || "#29ABE1" }}
                                  >
                                    {comm.name[0]}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className="font-bold text-gray-900 text-sm truncate">{comm.name}</h4>
                                      <button
                                        type="button"
                                        disabled={commTogglingSlug === comm.slug}
                                        onClick={() => handleToggleCommunityActive(comm)}
                                        title={comm.isActive === false ? "Click to activate" : "Click to deactivate"}
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border cursor-pointer transition-colors disabled:opacity-50 ${
                                          comm.isActive === false
                                            ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                                            : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                        }`}
                                      >
                                        {comm.isActive === false ? "Inactive" : "Active"}
                                      </button>
                                    </div>
                                    <p className="text-[10px] text-gray-400 font-mono truncate">{"/communities/" + comm.slug}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => handleOpenEditCommunity(comm)}
                                    title="Edit Community"
                                    className="p-1.5 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCommunity(comm.slug, comm.name)}
                                    title="Delete Community"
                                    className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {comm.description && <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-3">{comm.description}</p>}

                              <div className="flex items-center gap-2 text-[10px] text-gray-400 mb-4 flex-wrap">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {comm.lastPostAt
                                    ? `Last post: ${new Date(comm.lastPostAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`
                                    : "No posts yet"}
                                </span>
                                {comm.removedPostCount > 0 && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-semibold">
                                    {comm.removedPostCount} removed
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 flex-wrap">
                              <div className="text-[11px] text-gray-500 font-medium flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCommunityMembers(comm)}
                                  className="inline-flex items-center gap-1 text-gray-700 hover:text-black hover:underline underline-offset-2 cursor-pointer transition-colors"
                                  title="View and manage members"
                                >
                                  <Users className="w-3 h-3 text-gray-400" />
                                  <span className="font-semibold text-gray-900">{comm.memberCount}</span> members
                                </button>
                                <span className="text-gray-300">·</span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenCommunityPosts(comm)}
                                  className="inline-flex items-center gap-1 text-gray-700 hover:text-black hover:underline underline-offset-2 cursor-pointer transition-colors"
                                  title="View and moderate posts"
                                >
                                  <MessageSquare className="w-3 h-3 text-gray-400" />
                                  <span className="font-semibold text-gray-900">{comm.postCount}</span> posts
                                </button>
                              </div>

                              <Link
                                href={`/communities/${comm.slug}`}
                                target="_blank"
                                className="text-xs font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                View Feed <ExternalLink className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* TAB 9: EVENTS & WORKSHOPS */}
          {(activeTab as string) === "events" && (
            <div className="space-y-6 font-poppins">
              {/* Header Action & Search Controls Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
                {/* Search Bar for Events (Server-Side) */}
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search events by title, description, location, or date..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black focus:bg-white transition-all shadow-xs"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-black cursor-pointer p-0.5 rounded-full hover:bg-gray-200 transition-colors"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Add Event Button */}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={<Plus className="w-4 h-4" />}
                  iconPosition="left"
                  onClick={() => {
                    resetEventForm();
                    setShowAddEventModal(true);
                  }}
                  className="text-xs font-semibold cursor-pointer shadow-xs whitespace-nowrap px-4 py-2.5"
                >
                  Add Event
                </Button>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 bg-gray-100 p-1.5 rounded-xl flex-wrap">
                {[
                  { id: "ALL", label: "All Events" },
                  { id: "READING_SESSION", label: "Reading Sessions" },
                  { id: "DISCUSSION", label: "Discussions" },
                  { id: "WORKSHOP", label: "Workshops" },
                  { id: "EXHIBITION", label: "Exhibitions" },
                  { id: "FILM_SCREENING", label: "Film Screenings" },
                  { id: "OTHER", label: "Other Events" },
                  { id: "PAST_ARCHIVE", label: "Past Archives" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setEventFilterType(f.id);
                      setCurrentPage(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      eventFilterType === f.id ? "bg-black text-white shadow-xs" : "text-gray-600 hover:text-gray-900 hover:bg-gray-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Event Cards Grid or Empty State */}
              {eventsList.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center shadow-xs">
                  <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3 text-gray-400">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900">No events found</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    {searchQuery
                      ? `No events matched your search query "${searchQuery}". Try a different keyword or clear the search.`
                      : `No events currently in this category. Click "Add Event" to create one.`}
                  </p>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="mt-4 px-4 py-1.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-800 transition-colors cursor-pointer"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {eventsList.map((ev) => {
                  const fullImgUrl = ev.imageSrc
                    ? ev.imageSrc.startsWith("/")
                      ? `${API_BASE_URL.replace(/\/api$/, "")}${ev.imageSrc}`
                      : ev.imageSrc
                    : null;

                  return (
                    <div
                      key={ev.id}
                      className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition-all font-poppins"
                    >
                      <div>
                        {/* Image Preview Banner Container */}
                        <div className="relative w-full h-52 sm:h-60 rounded-2xl overflow-hidden mb-4 bg-gray-100 border border-gray-200/80 shadow-xs group">
                          {fullImgUrl ? (
                            <img
                              src={fullImgUrl}
                              alt={ev.title}
                              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-400 bg-gradient-to-br from-emerald-50/60 to-gray-150">
                              <Calendar className="w-10 h-10 text-emerald-600/40" />
                              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{ev.type.replace("_", " ")}</span>
                            </div>
                          )}
                        </div>

                        {/* Type & Status Header */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                              {ev.type.replace("_", " ")}
                            </span>
                            {ev.isPaid ? (
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1 shadow-2xs">
                                <span>₹{ev.price}</span>
                                <span className="text-[9px] uppercase tracking-wider text-amber-700 font-semibold">• Paid</span>
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                                Free Entry
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleTogglePublishEvent(ev.id)}
                              title="Toggle Published Status"
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border cursor-pointer transition ${
                                ev.isPublished
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                              }`}
                            >
                              {ev.isPublished ? "Published" : "Draft (Hidden)"}
                            </button>
                            <button
                              onClick={() => {
                                setEditingEventId(ev.id);
                                setEventFormType(ev.type);
                                setEventFormTitle(ev.title);
                                setEventFormDesc(ev.description);
                                setEventFormLoc(ev.location);
                                setEventFormTime(ev.time || "");
                                setEventFormDay(ev.day || "");
                                setEventFormMonthYear(ev.monthYear || "");
                                let sDate = "";
                                let eDate = "";
                                if (ev.eventDate) {
                                  const d = new Date(ev.eventDate);
                                  if (!isNaN(d.getTime())) {
                                    sDate = d.toISOString().split("T")[0];
                                  }
                                }
                                if (sDate && ev.day && (ev.day.includes("-") || ev.day.includes("–"))) {
                                  const parts = ev.day.split(/[-–]/).map((p: string) => p.trim());
                                  if (parts.length === 2 && !isNaN(Number(parts[1]))) {
                                    const endDayNum = Number(parts[1]);
                                    const [sy, sm] = sDate.split("-");
                                    eDate = `${sy}-${sm}-${String(endDayNum).padStart(2, "0")}`;
                                  }
                                }
                                setEventStartDate(sDate);
                                setEventEndDate(eDate);
                                setEventFormImage(ev.imageSrc || "");
                                setEventFormImages(Array.isArray(ev.images) && ev.images.length > 0 ? ev.images : (ev.imageSrc ? [ev.imageSrc] : []));
                                setEventFormRegisterHref(ev.registerHref || "");
                                setEventFormVideoUrl(ev.videoUrl || "");
                                if (ev.type === "PAST_ARCHIVE") {
                                  setPastArchiveMediaType(ev.videoUrl && ev.videoUrl.trim() ? "VIDEO" : "IMAGES");
                                }
                                setEventFormPublished(ev.isPublished);
                                setEventFormIsPaid(Boolean(ev.isPaid));
                                setEventFormPrice(ev.price !== undefined && ev.price !== null && Number(ev.price) > 0 ? String(ev.price) : "");
                                setShowAddEventModal(true);
                              }}
                              title="Edit Event"
                              className="p-1.5 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteEvent(ev.id, ev.title)}
                              title="Delete Event"
                              className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="text-lg font-bold text-gray-950 mb-2 leading-snug">{ev.title}</h3>

                        {/* Description */}
                        <p className="text-xs text-gray-600 leading-relaxed mb-4 line-clamp-3">{ev.description}</p>

                        {/* Meta Details */}
                        <div className="space-y-1.5 text-xs text-gray-500 font-medium mb-4">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <span>{ev.location}</span>
                          </div>
                          {ev.time && (
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              <span>{ev.time}</span>
                            </div>
                          )}
                          {ev.day && ev.monthYear && (
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              <span>{ev.day} {ev.monthYear}</span>
                            </div>
                          )}
                          {ev.videoUrl && (
                            <a
                              href={ev.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-900 font-semibold underline underline-offset-2 transition-colors"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>View Recording</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                            <Users className="w-3 h-3 text-gray-500" />
                            <span>{ev.registrationCount || 0} Registered</span>
                          </span>
                          <button
                            onClick={() => handleViewRegistrations(ev)}
                            className="text-xs font-bold text-black hover:text-emerald-700 underline cursor-pointer"
                          >
                            View Attendees →
                          </button>
                        </div>

                        {ev.type !== "PAST_ARCHIVE" && (
                          <button
                            onClick={() => handleOpenArchiveModal(ev)}
                            className="px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                          >
                            <Archive className="w-3.5 h-3.5 text-amber-700" />
                            <span>Move to Past Archive</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

              {/* Server-Side Pagination Footer */}
              <PaginationFooter meta={eventsMeta} onPageChange={handlePageChange} />
            </div>
          )}

          {/* Upcoming Book Releases Tab Panel */}
          {activeTab === "books" && (
            <div className="space-y-6 font-poppins">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-[28px] border border-gray-200/80 shadow-xs">
                <div>
                  <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    Publishing Showcase
                  </span>
                  <h2 className="text-2xl font-bold text-gray-950 mt-1.5 tracking-tight">Book Showcase</h2>
                  <p className="text-xs text-gray-500 mt-1">Manage physical book showcase cards & links displayed on the homepage.</p>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    resetBookForm();
                    setShowAddBookModal(true);
                  }}
                  className="px-5 py-2.5 bg-black hover:bg-gray-800 text-white rounded-xl shadow-xs cursor-pointer shrink-0"
                >
                  Add Book Release
                </Button>
              </div>

              {/* Search Bar for Books */}
              <div className="relative max-w-md w-full">
                <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search book releases by title or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Books List Grid - Compact Modern Design */}
              {booksList.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-gray-200/80 shadow-xs">
                  <BookOpen className="w-9 h-9 text-gray-300 mx-auto mb-2" />
                  <h3 className="text-sm font-bold text-gray-900">No Book Releases Found</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                    Click below to add a book release showcase to display on the homepage.
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      resetBookForm();
                      setShowAddBookModal(true);
                    }}
                  >
                    Add First Book Release
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                  {booksList.map((book) => (
                    <div
                      key={book.id}
                      className="group bg-white rounded-2xl p-2.5 sm:p-3 border border-gray-200/80 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-gray-300 transition-all duration-200"
                    >
                      <div>
                        {/* Cover Image with Floating Status Badge */}
                        <div className="relative w-full aspect-[3/4.2] rounded-xl overflow-hidden mb-2 bg-gradient-to-br from-purple-50 to-indigo-50 border border-gray-100">
                          {book.coverImage ? (
                            <Image
                              src={formatAssetUrl(book.coverImage)}
                              alt={book.title}
                              fill
                              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 16vw"
                              className="object-cover group-hover:scale-[1.02] transition-transform duration-200"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                              <BookOpen className="w-6 h-6 text-gray-300 mb-1" />
                              <span className="text-[10px] font-bold text-gray-700 line-clamp-2 leading-tight">
                                {book.title}
                              </span>
                            </div>
                          )}

                          {/* Floating Status Pill */}
                          <button
                            type="button"
                            onClick={() => handleTogglePublishBook(book.id)}
                            className={`absolute top-1.5 right-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
                              book.isPublished
                                ? "bg-emerald-600/90 hover:bg-emerald-700 text-white"
                                : "bg-black/70 hover:bg-black text-gray-200"
                            }`}
                            title={book.isPublished ? "Click to set as Draft" : "Click to Publish"}
                          >
                            {book.isPublished ? "Published" : "Draft"}
                          </button>
                        </div>

                        {/* Book Metadata */}
                        <h3
                          className="text-xs font-bold text-gray-950 tracking-tight leading-snug line-clamp-2 min-h-[2rem]"
                          title={book.title}
                        >
                          {book.title}
                        </h3>
                        <p className="text-[11px] font-medium text-gray-500 truncate mt-0.5">
                          {book.author}
                        </p>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-2 mt-2 border-t border-gray-100 flex flex-col gap-1.5">
                        {book.preorderLink ? (
                          <a
                            href={book.preorderLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-semibold text-purple-700 hover:text-purple-900 hover:underline flex items-center gap-1 truncate"
                          >
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate">Link</span>
                          </a>
                        ) : (
                          <span className="text-[10px] text-gray-400">No preorder URL</span>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBookId(book.id);
                              setBookFormTitle(book.title);
                              setBookFormAuthor(book.author);
                              setBookFormCoverImage(book.coverImage || "");
                              setBookFormPreorderLink(book.preorderLink || "");
                              setBookFormPublished(book.isPublished);
                              setShowAddBookModal(true);
                            }}
                            className="flex-1 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-bold rounded-lg transition cursor-pointer text-center"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBook(book.id)}
                            className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Delete Book Release"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Server-Side Pagination Footer */}
              <PaginationFooter meta={booksMeta} onPageChange={handlePageChange} />
            </div>
          )}

          {/* Media Showcase Tab Panel */}
          {activeTab === "media" && (
            <div className="space-y-6 font-poppins">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-[28px] border border-gray-200/80 shadow-xs">
                <div>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    Video & Media Showcase
                  </span>
                  <h2 className="text-2xl font-bold text-gray-950 mt-1.5 tracking-tight">Media Showcase Videos</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Manage videos displayed on the /media showcase page (Thumbnails auto-generated from YouTube).
                  </p>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    resetMediaForm();
                    setShowAddMediaModal(true);
                  }}
                  className="px-5 py-2.5 bg-black hover:bg-gray-800 text-white rounded-xl shadow-xs cursor-pointer shrink-0"
                >
                  Add Media Video
                </Button>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "ALL", label: "All Media" },
                  { id: "interviews", label: "Interviews" },
                  { id: "discussions", label: "Discussions & Debates" },
                  { id: "cultural", label: "Cultural Programmes" },
                  { id: "recordings", label: "Event Recordings" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setMediaCategoryFilter(cat.id);
                      if (currentPage !== 1) setCurrentPage(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      mediaCategoryFilter === cat.id
                        ? "bg-black text-white shadow-xs"
                        : "bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-gray-200/80 shadow-xs"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Media List Grid */}
              {mediaList.length === 0 ? (
                <div className="bg-white rounded-[28px] p-12 text-center border border-gray-200/80 shadow-xs">
                  <Video className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-gray-900">No Media Videos Added Yet</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-5">Click below to add a YouTube video to the media showcase.</p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      resetMediaForm();
                      setShowAddMediaModal(true);
                    }}
                  >
                    Add First Media Video
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mediaList.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-[24px] p-5 border border-gray-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow overflow-hidden"
                    >
                      <div>
                        {/* Thumbnail Preview */}
                        <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-gray-900 mb-3">
                          <img
                            src={`https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 left-2 bg-black/75 text-white text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider backdrop-blur-xs">
                            {item.category === "discussions" || item.category === "conversations"
                              ? "Discussions & Debates"
                              : item.category === "cultural"
                              ? "Cultural Programmes"
                              : item.category === "recordings"
                              ? "Event Recordings"
                              : "Interviews"}
                          </div>

                          <div className="absolute top-2 right-2 flex items-center gap-1.5">
                            <button
                              onClick={() => handleToggleFeaturedMedia(item.id)}
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition cursor-pointer shadow-xs ${
                                item.isFeatured
                                  ? "bg-amber-500 text-white shadow-amber-500/20"
                                  : "bg-black/60 text-white/90 hover:bg-black/80 backdrop-blur-xs"
                              }`}
                              title={item.isFeatured ? "Currently featured on Homepage" : "Click to feature on Homepage"}
                            >
                              {item.isFeatured ? "★ Featured" : "☆ Feature"}
                            </button>
                            <button
                              onClick={() => handleTogglePublishMedia(item.id)}
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition cursor-pointer shadow-xs ${
                                item.isPublished
                                  ? "bg-emerald-600 text-white"
                                  : "bg-gray-800 text-white/90 hover:bg-black"
                              }`}
                            >
                              {item.isPublished ? "Published" : "Draft"}
                            </button>
                          </div>
                        </div>

                        <h3 className="text-base font-bold text-gray-950 tracking-tight leading-snug break-words mb-2">
                          {item.title}
                        </h3>

                        <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed font-normal break-words">
                          {item.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                        <a
                          href={item.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1 truncate"
                        >
                          YouTube Link <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => {
                              setEditingMediaId(item.id);
                              setMediaFormTitle(item.title);
                              setMediaFormCategory(item.category === "conversations" ? "discussions" : item.category);
                              setMediaFormYoutubeUrl(item.youtubeUrl);
                              setMediaFormDesc(item.description);
                              setMediaFormPublished(item.isPublished);
                              setMediaFormFeatured(item.isFeatured || false);
                              setShowAddMediaModal(true);
                            }}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteMedia(item.id)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition cursor-pointer"
                            title="Delete Media Video"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Server-Side Pagination Footer */}
              <PaginationFooter meta={mediaMeta} onPageChange={handlePageChange} />
            </div>
          )}

          {/* Masika Digital Editions Tab Panel */}
          {activeTab === "editions" && (
            <div className="space-y-6 font-poppins">
              {/* Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-[28px] border border-gray-200/80 shadow-xs">
                <div>
                  <span className="bg-violet-100 text-violet-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">E-Magazine</span>
                  <h2 className="text-2xl font-bold text-gray-950 mt-1.5 tracking-tight">E-Magazine (Digital Editions)</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Upload PDF magazines with cover images. Preview and publish interactive digital flipbook editions for E-Magazine readers.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <input
                    ref={seedFolderInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleSeedFromLocalFolder}
                    {...({ webkitdirectory: "", directory: "" } as any)}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={seedingEditions ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    onClick={() => setShowSeedModal(true)}
                    disabled={seedingEditions}
                    className="px-4 py-2.5 bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 rounded-xl shadow-xs cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {seedingEditions ? "Seeding…" : "Seed Editions"}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={() => {
                      resetEditionForm();
                      setShowAddEditionModal(true);
                    }}
                    className="px-5 py-2.5 bg-black hover:bg-gray-800 text-white rounded-xl shadow-xs cursor-pointer shrink-0"
                  >
                    Add Edition
                  </Button>
                </div>
              </div>

              {/* Seed Editions Source Picker Modal */}
              {showSeedModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                  <div className="relative w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl font-poppins space-y-5">
                    <button
                      type="button"
                      onClick={() => setShowSeedModal(false)}
                      className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div>
                      <span className="bg-violet-100 text-violet-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                        Bulk Seed
                      </span>
                      <h3 className="text-lg font-bold text-gray-950 mt-2">Seed Editions</h3>
                      <p className="text-xs text-gray-500 mt-1">
                        Choose the <span className="font-semibold text-gray-700">prepared-editions</span> folder from your computer to upload directly to this site (works on both local and live production without SSH). Existing titles are skipped automatically.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => seedFolderInputRef.current?.click()}
                        className="w-full px-4 py-3 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                      >
                        <Upload className="w-4 h-4" />
                        Select prepared-editions Folder from Computer
                      </button>

                      <button
                        type="button"
                        onClick={handleSeedEditions}
                        className="w-full px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-xl transition cursor-pointer"
                      >
                        Or seed from server folder
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Seed Progress Banner */}
              {seedProgress && (
                <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-950 flex items-center gap-2">
                        {seedProgress.error ? (
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        ) : seedProgress.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Loader2 className="w-4 h-4 text-violet-600 animate-spin shrink-0" />
                        )}
                        <span>
                          {seedProgress.error
                            ? "Edition seeding failed"
                            : seedProgress.done
                            ? seedProgress.cancelled
                              ? "Edition seeding paused"
                              : "Edition seeding complete"
                            : seedProgress.total > 0
                            ? `Seeding editions (${Math.min(seedProgress.current + 1, seedProgress.total)} / ${seedProgress.total})`
                            : "Preparing edition seed…"}
                        </span>
                      </p>
                      {seedProgress.error ? (
                        <p className="text-xs text-rose-600 mt-1">{seedProgress.error}</p>
                      ) : seedProgress.currentTitle ? (
                        <p className="text-xs text-gray-500 mt-1 truncate">{seedProgress.currentTitle}</p>
                      ) : null}
                    </div>
                    {seedingEditions && seedProgress.total > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          seedCancelRef.current = true;
                        }}
                        className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold rounded-lg transition cursor-pointer shrink-0"
                      >
                        Stop
                      </button>
                    ) : seedProgress.done ? (
                      <button
                        type="button"
                        onClick={() => setSeedProgress(null)}
                        className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition cursor-pointer shrink-0"
                        aria-label="Dismiss seed status"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>

                  {seedProgress.total > 0 && (
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          seedProgress.error || seedProgress.failed > 0
                            ? "bg-amber-500"
                            : seedProgress.done
                            ? "bg-emerald-600"
                            : "bg-violet-600"
                        }`}
                        style={{
                          width: `${Math.min(100, Math.round((seedProgress.current / seedProgress.total) * 100))}%`,
                        }}
                      />
                    </div>
                  )}

                  {!seedProgress.error && (seedProgress.total > 0 || seedProgress.done) && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        Added: {seedProgress.created}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        Skipped: {seedProgress.skipped}
                      </span>
                      {seedProgress.failed > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700">
                          Failed: {seedProgress.failed}
                        </span>
                      )}
                    </div>
                  )}

                  {seedProgress.failedItems.length > 0 && (
                    <ul className="text-[11px] text-rose-600 bg-rose-50/60 border border-rose-100 rounded-xl p-3 space-y-1 max-h-32 overflow-y-auto">
                      {seedProgress.failedItems.map((msg, idx) => (
                        <li key={idx}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Editions List */}
              {editionsList.length === 0 ? (
                <div className="bg-white rounded-[28px] p-12 text-center border border-gray-200/80 shadow-xs">
                  <Archive className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-gray-900">No Editions Added Yet</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-5">Upload your first PDF magazine edition with a cover image.</p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      resetEditionForm();
                      setShowAddEditionModal(true);
                    }}
                  >
                    Add First Edition
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                  {editionsList.map((item, index) => {
                    const isLatestPublished = item.isPublished && editionsList.findIndex((e) => e.isPublished) === index;
                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border ${isLatestPublished ? "border-emerald-500 shadow-md ring-2 ring-emerald-500/20" : "border-gray-200/80 shadow-xs"} hover:shadow-md transition-shadow overflow-hidden flex flex-col h-full group`}
                      >
                        {/* Cover preview */}
                        <div className="relative w-full aspect-[3/4] bg-gray-100 overflow-hidden">
                          {item.coverImage ? (
                            <img src={formatAssetUrl(item.coverImage)} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-gray-300">
                              <Archive className="w-8 h-8" />
                              <span className="text-[11px] font-medium text-gray-400">No cover</span>
                            </div>
                          )}
                          {isLatestPublished && (
                            <div className="absolute top-2 left-2">
                              <span className="bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5" /> Live Latest Edition
                              </span>
                            </div>
                          )}
                          <div className="absolute top-2 right-2">
                            <button
                              onClick={() => handleTogglePublishEdition(item.id)}
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full transition cursor-pointer shadow-sm ${
                                item.isPublished
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                              }`}
                            >
                              {item.isPublished ? "Published" : "Draft"}
                            </button>
                          </div>
                        </div>

                        {/* Info */}
                        <div className="p-3.5 flex flex-col gap-2.5 flex-1">
                          <div>
                            <h3 className="text-xs sm:text-sm font-bold text-gray-950 tracking-tight leading-snug line-clamp-2" title={item.title}>
                              {item.title}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1 mt-auto">
                            {item.pdfUrl && (
                              <button
                                type="button"
                                onClick={() => setOpenFlipbookEdition(item)}
                                className="px-2.5 py-1.5 bg-[#E4F953] hover:bg-[#d8ed40] text-[#040706] text-[11px] font-bold rounded-lg transition cursor-pointer flex items-center gap-1 shadow-xs"
                              >
                                <BookOpen className="w-3 h-3" /> Preview
                              </button>
                            )}
                            <div className="ml-auto flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingEditionId(item.id);
                                  setEditionFormTitle(item.title);
                                  setEditionFormPdfUrl(item.pdfUrl);
                                  setEditionFormCoverImage(item.coverImage || "");
                                  setEditionFormSortOrder(item.sortOrder || 0);
                                  setEditionFormPublished(item.isPublished);
                                  setShowAddEditionModal(true);
                                }}
                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-bold rounded-lg transition cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteEdition(item.id)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition cursor-pointer"
                                title="Delete edition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <PaginationFooter meta={editionsMeta} onPageChange={handlePageChange} />
            </div>
          )}

          {/* Add/Edit Edition Modal */}
          {showAddEditionModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
              <div className="relative w-full max-w-lg bg-white rounded-2xl sm:rounded-[28px] p-4 sm:p-7 md:p-8 shadow-2xl font-poppins max-h-[92vh] sm:max-h-[90vh] overflow-y-auto">
                <button
                  onClick={() => {
                    setShowAddEditionModal(false);
                    resetEditionForm();
                  }}
                  className="absolute top-4 sm:top-5 right-4 sm:right-5 p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="mb-6">
                  <span className="bg-violet-100 text-violet-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    {editingEditionId ? "Edit Edition" : "Add Edition"}
                  </span>
                  <h3 className="text-xl font-bold text-gray-950 mt-2">{editingEditionId ? "Update Edition" : "Upload New Edition"}</h3>
                  <p className="text-xs text-gray-500 mt-1">Upload a PDF magazine and cover image.</p>
                </div>

                <form onSubmit={handleSaveEdition} className="space-y-5">
                  {/* Title */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Edition Title *</label>
                    <input
                      type="text"
                      value={editionFormTitle}
                      onChange={(e) => setEditionFormTitle(e.target.value)}
                      placeholder="e.g. Akam September 2025"
                      required
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                  </div>

                  {/* PDF Upload */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">PDF Magazine *</label>
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center">
                      {uploadingEditionPdf ? (
                        <div className="flex flex-col items-center justify-center py-3 gap-2">
                          <RefreshCw className="w-6 h-6 text-violet-600 animate-spin" />
                          <div className="text-center">
                            <span className="text-xs font-semibold text-violet-800">
                              {editionFormPdfUrl ? "Replacing & Uploading PDF…" : "Uploading PDF Magazine…"}
                            </span>
                            <p className="text-[10px] text-gray-400 mt-0.5">Please wait, this may take a few moments for large files</p>
                          </div>
                        </div>
                      ) : editionFormPdfUrl ? (
                        <div className="flex items-center gap-3">
                          <div className="flex-1 text-left min-w-0">
                            <p className="text-xs font-semibold text-violet-700 truncate">✓ PDF uploaded</p>
                            <a
                              href={editionFormPdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-gray-400 hover:underline truncate block max-w-full"
                            >
                              {editionFormPdfUrl.split("/").pop()}
                            </a>
                          </div>
                          <label className="cursor-pointer px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-semibold text-gray-700 transition shrink-0">
                            Replace
                            <input
                              type="file"
                              accept="application/pdf"
                              className="hidden"
                              onChange={handleEditionPdfUpload}
                              disabled={uploadingEditionPdf}
                            />
                          </label>
                        </div>
                      ) : (
                        <label className="cursor-pointer flex flex-col items-center gap-2">
                          <Archive className="w-6 h-6 text-gray-400" />
                          <span className="text-xs font-semibold text-gray-600">Click to upload PDF</span>
                          <span className="text-[10px] text-gray-400">Max 50MB</span>
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={handleEditionPdfUpload}
                            disabled={uploadingEditionPdf}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Cover Image Upload */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Cover Image *
                    </label>
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-4">
                      {uploadingEditionCover ? (
                        <div className="flex flex-col items-center justify-center py-3 gap-2">
                          <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin" />
                          <div className="text-center">
                            <span className="text-xs font-semibold text-emerald-800">
                              {editionFormCoverImage ? "Replacing Cover Image…" : "Uploading Cover Image…"}
                            </span>
                            <p className="text-[10px] text-gray-400 mt-0.5">Please wait…</p>
                          </div>
                        </div>
                      ) : editionFormCoverImage ? (
                        <div className="flex items-center gap-3">
                          <img
                            src={editionFormCoverImage}
                            alt="Cover preview"
                            className="w-16 h-20 object-cover rounded-lg border border-gray-200 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-emerald-700">✓ Cover uploaded</p>
                            <label className="mt-1.5 cursor-pointer px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-semibold text-gray-700 transition inline-block">
                              Change
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleEditionCoverUpload}
                                disabled={uploadingEditionCover}
                              />
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditionFormCoverImage("")}
                            className="p-1 text-gray-400 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="cursor-pointer flex flex-col items-center gap-2">
                          <BookOpen className="w-6 h-6 text-gray-400" />
                          <span className="text-xs font-semibold text-gray-600">Click to upload cover image</span>
                          <span className="text-[10px] text-gray-400">JPG, PNG, WebP</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleEditionCoverUpload}
                            disabled={uploadingEditionCover}
                          />
                        </label>
                      )}
                    </div>
                  </div>



                  {/* Published toggle */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                      <p className="text-xs font-semibold text-gray-800">Published</p>
                      <p className="text-[10px] text-gray-500">Show this edition on the E-Magazine page</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditionFormPublished(!editionFormPublished)}
                      className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${
                        editionFormPublished ? "bg-emerald-500" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                          editionFormPublished ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        setShowAddEditionModal(false);
                        resetEditionForm();
                      }}
                      className="w-full sm:w-auto flex-1 justify-center border border-gray-200"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={
                        submittingEdition ||
                        uploadingEditionPdf ||
                        uploadingEditionCover ||
                        !editionFormTitle.trim() ||
                        !editionFormPdfUrl.trim() ||
                        !editionFormCoverImage.trim()
                      }
                      className="w-full sm:w-auto flex-1 justify-center bg-black hover:bg-gray-800 text-white"
                    >
                      {submittingEdition
                        ? "Saving…"
                        : uploadingEditionPdf
                        ? "Uploading PDF…"
                        : uploadingEditionCover
                        ? "Uploading Cover…"
                        : editingEditionId
                        ? "Update Edition"
                        : "Save Edition"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Reader Reviews Management Tab Panel */}
          {activeTab === "reviews" && (
            <div className="space-y-6 font-poppins">
              {/* Top Showcase Header Card */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-[28px] border border-gray-200/80 shadow-xs">
                <div>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5 shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    Homepage Testimonials & Reviews
                  </span>
                  <h2 className="text-2xl font-bold text-gray-950 mt-2 tracking-tight">Reader Reviews & Testimonials</h2>
                  <p className="text-xs text-gray-500 mt-1 max-w-xl">
                    Create, edit, and curate testimonials displayed in the &ldquo;How Akam Makes A Difference&rdquo; section on the homepage.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={<Plus className="w-4 h-4" />}
                    iconPosition="left"
                    onClick={() => {
                      resetReviewForm();
                      setShowAddReviewModal(true);
                    }}
                    className="bg-black hover:bg-gray-800 text-white px-5 py-2.5 rounded-full text-xs font-semibold shadow-md cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Add New Review
                  </Button>
                </div>
              </div>

              {/* Search & Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search reviews by name, role, or quote content..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs transition-all"
                  />
                </div>
              </div>

              {/* Reviews List / Table */}
              {loading ? (
                <div className="py-20 flex justify-center items-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black"></div>
                </div>
              ) : reviewsList.length === 0 ? (
                <div className="bg-white rounded-[28px] p-12 text-center border border-gray-200/80 shadow-xs">
                  <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-gray-900">No Reader Reviews Found</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                    Create testimonials to display on the homepage &ldquo;How Akam Makes A Difference&rdquo; section.
                  </p>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      resetReviewForm();
                      setShowAddReviewModal(true);
                    }}
                    className="bg-black text-white"
                  >
                    Create First Review
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Mobile Card List View (< 640px) */}
                  <div className="block sm:hidden space-y-4">
                    {reviewsList.map((rev) => {
                      const photo = rev.image ? formatAssetUrl(rev.image) : null;
                      return (
                        <div key={rev.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                                {photo ? (
                                  <img src={photo} alt={rev.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-emerald-100 text-emerald-800 font-bold text-sm">
                                    {rev.name[0]}
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-gray-900 text-xs truncate">{rev.name}</h4>
                                {rev.role && <p className="text-[10px] text-gray-500 truncate">{rev.role}</p>}
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-xl text-[10px] font-bold ${
                                rev.isPublished ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {rev.isPublished ? "Published" : "Draft"}
                            </span>
                          </div>

                          <div className="text-xs italic text-gray-800 bg-gray-50 p-3 rounded-xl border border-gray-100">
                            &ldquo;{rev.quote}&rdquo;
                          </div>

                          <div className="pt-2 border-t border-gray-100 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingReviewId(rev.id);
                                setReviewFormName(rev.name || "");
                                setReviewFormRole(rev.role || "");
                                setReviewFormQuote(rev.quote || "");
                                setReviewFormImage(rev.image || "");
                                setReviewFormPublished(rev.isPublished ?? true);
                                setShowAddReviewModal(true);
                              }}
                              className="text-xs font-bold text-gray-700 hover:text-black"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev.id)}
                              className="text-xs font-bold text-rose-600 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table View (>= 640px) */}
                  <div className="hidden sm:block bg-white border border-gray-200 rounded-[28px] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                            <th className="py-4 px-6">Reviewer</th>
                            <th className="py-4 px-6">Quote Content</th>
                            <th className="py-4 px-6">Homepage Status</th>
                            <th className="py-4 px-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-gray-800">
                          {reviewsList.map((rev) => {
                            const photo = rev.image ? formatAssetUrl(rev.image) : null;
                            return (
                              <tr key={rev.id} className="hover:bg-gray-50/80 transition-colors">
                                <td className="py-4 px-6 font-semibold text-gray-900">
                                  <div className="flex items-center gap-3">
                                    <div className="relative w-10 h-10 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                                      {photo ? (
                                        <img src={photo} alt={rev.name} className="w-full h-full object-cover" />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-emerald-100 text-emerald-800 font-bold text-sm">
                                          {rev.name[0]}
                                        </div>
                                      )}
                                    </div>
                                    <div className="min-w-0 max-w-[180px]">
                                      <p className="truncate font-bold text-gray-900">{rev.name}</p>
                                      {rev.role && <p className="truncate text-[11px] text-gray-500 font-normal">{rev.role}</p>}
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-6 max-w-[380px]">
                                  <div className="italic text-gray-800 line-clamp-2 leading-relaxed bg-gray-50/80 p-2.5 rounded-xl border border-gray-100">
                                    &ldquo;{rev.quote}&rdquo;
                                  </div>
                                </td>
                                <td className="py-4 px-6 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePublishReview(rev.id)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs ${
                                      rev.isPublished
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200"
                                        : "bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200"
                                    }`}
                                  >
                                    {rev.isPublished ? "Published" : "Draft / Hidden"}
                                  </button>
                                </td>
                                <td className="py-4 px-6 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingReviewId(rev.id);
                                        setReviewFormName(rev.name || "");
                                        setReviewFormRole(rev.role || "");
                                        setReviewFormQuote(rev.quote || "");
                                        setReviewFormImage(rev.image || "");
                                        setReviewFormPublished(rev.isPublished ?? true);
                                        setShowAddReviewModal(true);
                                      }}
                                      className="p-2 text-gray-600 hover:text-black hover:bg-gray-100 rounded-xl transition cursor-pointer"
                                      title="Edit Review"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteReview(rev.id)}
                                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                      title="Delete Review"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <PaginationFooter meta={reviewsMeta} onPageChange={handlePageChange} />
                </div>
              )}

              {/* Add / Edit Review Modal */}
              {showAddReviewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
                  <div className="relative w-full max-w-lg bg-white rounded-[32px] p-6 sm:p-8 shadow-2xl font-poppins">
                    <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
                      <h3 className="text-xl font-bold text-gray-900">
                        {editingReviewId ? "Edit Reader Review" : "Add New Reader Review"}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddReviewModal(false);
                          resetReviewForm();
                        }}
                        className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveReview} className="space-y-4">
                      {/* Reviewer Name */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Reviewer Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rohan V."
                          value={reviewFormName}
                          onChange={(e) => setReviewFormName(e.target.value)}
                          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>

                      {/* Designation / Role */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Designation / Role <span className="text-gray-400 font-normal">(optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Doctor, Architect & Writer"
                          value={reviewFormRole}
                          onChange={(e) => setReviewFormRole(e.target.value)}
                          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>

                      {/* Reviewer Photo Upload */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Reviewer Photo <span className="text-gray-400 font-normal">(optional)</span>
                        </label>
                        <div className="flex items-center gap-3">
                          {reviewFormImage ? (
                            <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-gray-200 shrink-0">
                              <img src={formatAssetUrl(reviewFormImage)} alt="Preview" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setReviewFormImage("")}
                                className="absolute top-0.5 right-0.5 p-1 bg-black/70 text-white rounded-full hover:bg-black"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : null}

                          <label className="flex-1 flex flex-col items-center justify-center p-3 border-2 border-dashed border-gray-200 hover:border-black rounded-xl cursor-pointer transition">
                            <span className="text-xs font-semibold text-gray-700">
                              {uploadingReviewImage ? "Uploading Photo..." : "Upload Photo"}
                            </span>
                            <span className="text-[10px] text-gray-400">JPG, PNG, WebP</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleReviewImageUpload}
                              disabled={uploadingReviewImage}
                            />
                          </label>
                        </div>
                      </div>

                      {/* Quote Content */}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Quote / Testimonial Content <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={4}
                          placeholder="Enter reader testimonial quote..."
                          value={reviewFormQuote}
                          onChange={(e) => setReviewFormQuote(e.target.value)}
                          className="w-full border border-gray-200 rounded-xl p-3 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>

                      {/* Published Toggle */}
                      <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl">
                        <div>
                          <p className="text-xs font-semibold text-gray-800">Published</p>
                          <p className="text-[10px] text-gray-500">Show this review on homepage carousel</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReviewFormPublished(!reviewFormPublished)}
                          className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${
                            reviewFormPublished ? "bg-emerald-500" : "bg-gray-300"
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                              reviewFormPublished ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3 pt-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="md"
                          onClick={() => {
                            setShowAddReviewModal(false);
                            resetReviewForm();
                          }}
                          className="flex-1 border border-gray-200"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          variant="primary"
                          size="md"
                          disabled={submittingReview || !reviewFormName.trim() || !reviewFormQuote.trim()}
                          className="flex-1 bg-black hover:bg-gray-800 text-white"
                        >
                          {submittingReview ? "Saving…" : editingReviewId ? "Update Review" : "Save Review"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Subscriptions & Pass Management Tab Panel (includes Subscribers + Student Verifications sub-tabs) */}
          {(activeTab === "subscriptions" || (activeTab as string) === "student-verifications") && (
            <SubscriptionManagementPanel
              currentUserEmail={user?.email || "editorial@akamdigital.com"}
              currentUserName={user?.name || "Akam Editorial Board"}
              onNotify={(msg) => {
                setFeedbackMessage(msg);
                setTimeout(() => setFeedbackMessage(null), 3500);
              }}
            />
          )}
        </div>
      </main>

      {/* Reader Modal */}
      {selectedStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-4xl max-h-[92vh] sm:max-h-[90vh] bg-white rounded-2xl sm:rounded-[32px] p-4 sm:p-7 md:p-8 shadow-2xl flex flex-col font-poppins min-h-0">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 sm:pb-4 border-b border-gray-100 mb-4 sm:mb-6 gap-3 shrink-0">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-2">
                  <span className="bg-[#E4F953] text-[#040706] font-bold text-[9px] sm:text-[10px] uppercase tracking-wider px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-xl shadow-xs">
                    {selectedStory.status === "PUBLISHED_EMAGAZINE"
                      ? "PUBLISHED IN MAGAZINE"
                      : selectedStory.status === "APPROVED_EMAGAZINE"
                      ? "MAGAZINE (PENDING)"
                      : selectedStory.status === "APPROVED"
                      ? "PUBLISHED WORK"
                      : "REVIEWING SUBMISSION"}
                  </span>
                  {selectedStory.submissionType === "PAINTING" ? (
                    <span className="bg-purple-700 text-white font-bold text-[9px] sm:text-[10px] uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl shadow-xs flex items-center gap-1">
                      <Palette className="w-3 h-3" /> Visual Arts
                    </span>
                  ) : selectedStory.submissionType === "VIDEO" ? (
                    <span className="bg-blue-600 text-white font-bold text-[9px] sm:text-[10px] uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl shadow-xs flex items-center gap-1">
                      <Video className="w-3 h-3" /> Video
                    </span>
                  ) : (
                    <span className="bg-gray-900 text-white font-bold text-[9px] sm:text-[10px] uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl shadow-xs flex items-center gap-1">
                      <FileText className="w-3 h-3" /> Article
                    </span>
                  )}
                  {selectedStory.submissionType !== "PAINTING" && selectedStory.submissionType !== "VIDEO" && selectedStory.category && (
                    <span className="bg-black text-white font-bold text-[9px] sm:text-[10px] uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl shadow-xs">
                      Category: {selectedStory.category}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-950 leading-snug sm:leading-tight break-words">{selectedStory.title}</h2>
                {selectedStory.description && (
                  <div className="mt-2.5 sm:mt-3.5 rounded-2xl text-xs sm:text-sm text-gray-700 leading-relaxed">
                    <p className="whitespace-pre-wrap">{selectedStory.description}</p>
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1">By {selectedStory.authorName || selectedStory.authorEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStory(null)}
                className="p-1.5 sm:p-2 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer shrink-0 -mr-1 -mt-1"
                aria-label="Close"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* Content Scroll Container */}
            <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 overscroll-contain space-y-6 min-h-0">
              {/* Video Player Embed & Thumbnail Preview if VIDEO submission */}
              {selectedStory.submissionType === "VIDEO" && (() => {
                const embed = selectedStory.mediaUrl ? getAddSubmissionVideoEmbed(selectedStory.mediaUrl) : null;
                const hasPlayer = Boolean(embed?.type === "direct" || embed?.embedUrl);
                return (
                  <div className="w-full max-w-3xl mx-auto mb-6 sm:mb-8 shrink-0 space-y-5">
                    {hasPlayer && selectedStory.coverImageUrl && (
                      <div className="flex flex-col items-center gap-2">
                        <div className="relative w-[190px] sm:w-[210px] aspect-[3/4] rounded-[16px] overflow-hidden bg-gray-100 border border-gray-200 shadow-sm">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={formatAssetUrl(selectedStory.coverImageUrl)}
                            alt={selectedStory.title || "Video Thumbnail Preview"}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      </div>
                    )}

                    <div className="w-full rounded-[20px] sm:rounded-[24px] overflow-hidden shadow-md aspect-video bg-black relative flex items-center justify-center">
                      {embed?.type === "direct" ? (
                        <video
                          src={formatAssetUrl(embed.directUrl)}
                          controls
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      ) : embed?.embedUrl ? (
                        <iframe
                          src={embed.embedUrl}
                          title="Video Preview"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      ) : selectedStory.coverImageUrl ? (
                        <div className="relative w-full h-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={formatAssetUrl(selectedStory.coverImageUrl)}
                            alt={selectedStory.title}
                            className="w-full h-full object-cover object-center"
                          />
                          {selectedStory.mediaUrl && (
                            <a
                              href={selectedStory.mediaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/50 transition-colors group cursor-pointer z-10"
                            >
                              <div className="w-14 h-14 rounded-full bg-white/90 text-gray-900 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                <Play className="w-6 h-6 fill-current ml-1 text-black" />
                              </div>
                            </a>
                          )}
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white text-xs p-6">
                          {selectedStory.mediaUrl ? (
                            <a href={selectedStory.mediaUrl} target="_blank" rel="noreferrer" className="underline font-semibold hover:text-[#E4F953]">
                              Open Video Link in New Tab
                            </a>
                          ) : (
                            <span className="text-gray-400">No video source provided</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Painting Artwork Display */}
              {selectedStory.submissionType === "PAINTING" && (() => {
                const galleryImages: Array<{ src: string; alt: string }> = [];
                const seen = new Set<string>();

                if (selectedStory.content) {
                  const imgRegex = /!\[(.*?)\]\((.*?)\)/g;
                  let match;
                  while ((match = imgRegex.exec(selectedStory.content)) !== null) {
                    const url = match[2]?.trim();
                    if (url && !seen.has(url)) {
                      seen.add(url);
                      galleryImages.push({ src: url, alt: match[1] || selectedStory.title || "Visual Arts Artwork" });
                    }
                  }
                }

                if (selectedStory.mediaUrl && !seen.has(selectedStory.mediaUrl.trim())) {
                  seen.add(selectedStory.mediaUrl.trim());
                  galleryImages.unshift({ src: selectedStory.mediaUrl.trim(), alt: selectedStory.title || "Primary Artwork" });
                }

                if (galleryImages.length === 0 && selectedStory.coverImageUrl && !seen.has(selectedStory.coverImageUrl.trim())) {
                  galleryImages.push({ src: selectedStory.coverImageUrl.trim(), alt: selectedStory.title || "Cover Artwork" });
                }

                if (galleryImages.length === 0) return null;

                const safeIdx = Math.min(Math.max(0, activeReaderImageIndex), galleryImages.length - 1);
                const currentImg = galleryImages[safeIdx] || galleryImages[0];

                return (
                  <div className="w-full max-w-3xl mx-auto mb-6 sm:mb-8 space-y-3">
                    {/* Main Artwork Display Card */}
                    <div
                      onClick={() =>
                        setLightboxState({
                          isOpen: true,
                          images: galleryImages,
                          initialIndex: safeIdx,
                          title: selectedStory.title,
                          subtitle: `By ${selectedStory.authorName || selectedStory.authorEmail || "Author"} • Visual Arts`,
                          badgeLabel: "Visual Arts",
                        })
                      }
                      className="relative w-full rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#0A0D0C] border border-gray-200/80 shadow-sm flex items-center justify-center p-2.5 sm:p-4 group cursor-zoom-in hover:border-purple-400/80 transition-all duration-300"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formatAssetUrl(currentImg.src)}
                        alt={currentImg.alt}
                        className="w-full max-h-[500px] sm:max-h-[550px] object-contain rounded-xl block group-hover:scale-[1.01] transition-transform duration-300"
                      />

                      {/* Top Right Click to Expand Hint Pill */}
                      <div className="absolute top-3 right-3 z-10 bg-black/75 hover:bg-black/90 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-lg border border-white/20 transition-transform group-hover:scale-105 pointer-events-none">
                        <Maximize2 className="w-3.5 h-3.5 text-[#E4F953]" />
                        <span>Click to expand full size</span>
                      </div>

                      {/* Prev / Next navigation arrows when multiple images */}
                      {galleryImages.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveReaderImageIndex((prev) => (prev > 0 ? prev - 1 : galleryImages.length - 1));
                            }}
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-80 group-hover:opacity-100 shadow-md cursor-pointer hover:scale-105"
                            aria-label="Previous artwork image"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveReaderImageIndex((prev) => (prev < galleryImages.length - 1 ? prev + 1 : 0));
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-80 group-hover:opacity-100 shadow-md cursor-pointer hover:scale-105"
                            aria-label="Next artwork image"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </>
                      )}

                      {/* Bottom Artwork Badge */}
                      <div className="absolute bottom-3 right-3 z-10 bg-black/80 backdrop-blur-md text-white text-[10px] sm:text-[11px] font-semibold px-2.5 sm:px-3 py-1 rounded-xl flex items-center gap-1.5 shadow-xs pointer-events-none">
                        <Palette className="w-3.5 h-3.5 text-purple-300" />
                        <span>
                          {galleryImages.length > 1
                            ? `Image ${safeIdx + 1} of ${galleryImages.length} (Click to expand)`
                            : "Original Artwork (Click to expand)"}
                        </span>
                      </div>
                    </div>

                    {/* Gallery Thumbnails */}
                    {galleryImages.length > 1 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">
                        {galleryImages.map((img, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              setActiveReaderImageIndex(idx);
                              setLightboxState({
                                isOpen: true,
                                images: galleryImages,
                                initialIndex: idx,
                                title: selectedStory.title,
                                subtitle: `By ${selectedStory.authorName || selectedStory.authorEmail || "Author"} • Visual Arts`,
                                badgeLabel: "Visual Arts",
                              });
                            }}
                            className={`relative rounded-xl overflow-hidden border-2 aspect-[4/3] bg-gray-900 cursor-pointer group transition-all ${
                              idx === safeIdx
                                ? "border-purple-600 ring-2 ring-purple-300/60 shadow-md scale-102"
                                : "border-gray-200 hover:border-purple-400 hover:opacity-100 opacity-80"
                            }`}
                            title={`Inspect image #${idx + 1}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={formatAssetUrl(img.src)}
                              alt={img.alt}
                              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 z-10 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                              <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
                            </div>
                            <span className="absolute bottom-1 left-1 z-10 bg-black/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                              #{idx + 1} {idx === 0 ? "(Cover)" : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Article Cover Image Preview */}
              {selectedStory.submissionType !== "VIDEO" && selectedStory.submissionType !== "PAINTING" && (selectedStory.coverImageUrl || selectedStory.mediaUrl) && (
                <div className="flex justify-center mb-6 sm:mb-8 shrink-0">
                  <div className="relative w-[190px] sm:w-[210px] aspect-[3/4] rounded-[16px] overflow-hidden bg-gray-100 border border-gray-200 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formatAssetUrl(selectedStory.coverImageUrl || selectedStory.mediaUrl || "")}
                      alt={selectedStory.title || "Cover Preview"}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              )}

              {/* Content Parser */}
              <div className="mb-4 flex-1 max-w-3xl mx-auto w-full">
                {(() => {
                  const contentToRender =
                    selectedStory.submissionType === "PAINTING" && selectedStory.content
                      ? selectedStory.content.replace(/!\[(.*?)\]\((.*?)\)/g, "").trim()
                      : selectedStory.content;
                  if (!contentToRender && selectedStory.submissionType === "PAINTING") return null;
                  return renderStoryContent(contentToRender);
                })()}
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="shrink-0 pt-4 border-t border-gray-100 mt-3 sm:mt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 bg-white">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedStory(null)}
                className="w-full sm:w-auto justify-center border border-gray-300 text-gray-700 hover:bg-gray-100 cursor-pointer text-xs sm:text-sm font-medium py-2.5 sm:py-1.5"
              >
                Close Preview
              </Button>

              <div className="grid grid-cols-1 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
                {selectedStory.status === "PENDING" && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const s = selectedStory;
                        setSelectedStory(null);
                        setRejectingStory(s);
                      }}
                      className="w-full sm:w-auto justify-center text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer text-xs sm:text-sm font-medium py-2.5 sm:py-1.5 whitespace-nowrap"
                    >
                      Reject with Note
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<BookOpen className="w-4 h-4 text-purple-600 shrink-0" />}
                      iconPosition="left"
                      onClick={() => handleReview(selectedStory.id, "APPROVED_EMAGAZINE")}
                      disabled={actionLoading}
                      className="w-full sm:w-auto justify-center bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 font-semibold cursor-pointer text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap"
                    >
                      Approve for Magazine
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<CheckCircle2 className="w-4 h-4 shrink-0" />}
                      iconPosition="left"
                      onClick={() => handleReview(selectedStory.id, "APPROVED")}
                      disabled={actionLoading}
                      className="w-full sm:w-auto justify-center cursor-pointer bg-black text-white hover:bg-gray-800 font-semibold text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap"
                    >
                      Approve & Publish
                    </Button>
                  </>
                )}

                {selectedStory.status === "APPROVED_EMAGAZINE" && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Undo className="w-4 h-4 text-gray-500 shrink-0" />}
                      iconPosition="left"
                      onClick={() => {
                        const sId = selectedStory.id;
                        if (confirm("Return this story to the Pending Review Queue?")) {
                          setSelectedStory(null);
                          handleReview(sId, "PENDING");
                        }
                      }}
                      disabled={actionLoading}
                      className="w-full sm:w-auto justify-center text-gray-700 border-gray-300 hover:bg-gray-100 font-semibold cursor-pointer text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap"
                    >
                      Return to Queue
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<BookOpen className="w-4 h-4 text-[#040706] shrink-0" />}
                      iconPosition="left"
                      onClick={() => {
                        const sId = selectedStory.id;
                        if (confirm("Publish this submission to the official AKAM Magazine edition?")) {
                          setSelectedStory(null);
                          handleReview(sId, "PUBLISHED_EMAGAZINE");
                        }
                      }}
                      disabled={actionLoading}
                      className="w-full sm:w-auto justify-center bg-[#E4F953] hover:bg-[#d5ea44] text-[#040706] font-bold cursor-pointer text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap shadow-xs"
                    >
                      Publish to Magazine
                    </Button>
                  </>
                )}

                {selectedStory.status === "PUBLISHED_EMAGAZINE" && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Undo className="w-4 h-4 text-gray-500 shrink-0" />}
                    iconPosition="left"
                    onClick={() => {
                      const sId = selectedStory.id;
                      if (confirm("Move this submission back to Magazine Pending?")) {
                        setSelectedStory(null);
                        handleReview(sId, "APPROVED_EMAGAZINE");
                      }
                    }}
                    disabled={actionLoading}
                    className="w-full sm:w-auto justify-center text-amber-700 border-amber-300 hover:bg-amber-50 font-semibold cursor-pointer text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap"
                  >
                    Unpublish from Magazine
                  </Button>
                )}

                {selectedStory.status === "APPROVED" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const sId = selectedStory.id;
                      const sTitle = selectedStory.title;
                      setSelectedStory(null);
                      handleUnpublishStory(sId, sTitle);
                    }}
                    className="w-full sm:w-auto justify-center text-amber-700 border-amber-300 hover:bg-amber-50 font-semibold cursor-pointer text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap"
                  >
                    Unpublish Story
                  </Button>
                )}

                {selectedStory.status === "UNPUBLISHED" && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Globe className="w-4 h-4 text-emerald-200 shrink-0" />}
                    iconPosition="left"
                    onClick={() => {
                      const sId = selectedStory.id;
                      setSelectedStory(null);
                      handlePublishStory(sId);
                    }}
                    className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer text-xs sm:text-sm py-2.5 sm:py-1.5 whitespace-nowrap"
                  >
                    Publish to Web
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectingStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-[28px] p-5 sm:p-8 shadow-2xl font-poppins">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Reject Submission</h3>
            <p className="text-xs text-gray-600 mb-4">
              Provide feedback for <span className="font-semibold">{rejectingStory.title}</span> author.
            </p>

            <textarea
              rows={4}
              placeholder="Explain why this content needs revision..."
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl text-sm outline-none focus:border-black mb-4"
            />

            <div className="flex items-center justify-end gap-3 flex-col sm:flex-row w-full">
              <Button variant="ghost" size="sm" onClick={() => setRejectingStory(null)} className="w-full sm:w-auto justify-center">
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleReview(rejectingStory.id, "REJECTED", rejectionNote)}
                disabled={actionLoading}
                className="w-full sm:w-auto justify-center bg-rose-600 hover:bg-rose-700 text-white border-none shadow-xs"
              >
                {actionLoading ? "Rejecting..." : "Confirm Rejection"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Community Modal */}
      {showAddCommModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl font-poppins">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h3 className="text-xl font-bold text-gray-950">
                {editingCommSlug ? "Edit Community" : "Add New Community"}
              </h3>
              <button
                onClick={() => {
                  setShowAddCommModal(false);
                  setEditingCommSlug(null);
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCommunity} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Community Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCommName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewCommName(val);
                    if (!editingCommSlug && !newCommSlug) {
                      setNewCommSlug(val.toLowerCase().trim().replace(/\s+/g, "-"));
                    }
                  }}
                  placeholder="e.g. Science & Philosophy"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">{"URL Slug (r/...)"}</label>
                <input
                  type="text"
                  value={newCommSlug}
                  onChange={(e) => setNewCommSlug(e.target.value)}
                  placeholder="e.g. science-philosophy"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">Description</label>
                <textarea
                  rows={3}
                  value={newCommDesc}
                  onChange={(e) => setNewCommDesc(e.target.value)}
                  placeholder="What is this community about?"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">Brand Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={newCommColor}
                    onChange={(e) => setNewCommColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer border-none"
                  />
                  <input
                    type="text"
                    value={newCommColor}
                    onChange={(e) => setNewCommColor(e.target.value)}
                    className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-900 outline-none"
                  />
                </div>
              </div>

              {/* Status / Active Toggle */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
                <div>
                  <span className="text-xs font-bold text-gray-900 block">Active Status</span>
                  <span className="text-[11px] text-gray-500 block">
                    {newCommIsActive ? "Visible in public communities roster" : "Hidden from public view"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setNewCommIsActive(!newCommIsActive)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    newCommIsActive ? "bg-emerald-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      newCommIsActive ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowAddCommModal(false);
                    setEditingCommSlug(null);
                  }}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={creatingComm || !newCommName.trim()}
                  className="px-6 py-2"
                >
                  {creatingComm ? "Saving..." : editingCommSlug ? "Save Changes" : "Create Community"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Event Modal */}
      {showAddEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-lg bg-white rounded-[28px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h3 className="text-xl font-bold text-gray-950">{editingEventId ? "Edit Event" : "Add Event"}</h3>
              <button
                onClick={() => {
                  setShowAddEventModal(false);
                  resetEventForm();
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4">
              {/* Event Type */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Event Category / Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: "READING_SESSION", label: "Reading Session" },
                    { id: "DISCUSSION", label: "Discussion" },
                    { id: "WORKSHOP", label: "Workshop" },
                    { id: "EXHIBITION", label: "Exhibition" },
                    { id: "FILM_SCREENING", label: "Film Screening" },
                    { id: "OTHER", label: "Other Event" },
                    { id: "PAST_ARCHIVE", label: "Past Archive" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEventFormType(t.id as any)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                        eventFormType === t.id
                          ? "bg-black text-white border-black font-bold shadow-xs"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={eventFormTitle}
                  onChange={(e) => setEventFormTitle(e.target.value)}
                  placeholder="e.g. Voices of Classic Malayalam Short Stories"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={eventFormDesc}
                  onChange={(e) => setEventFormDesc(e.target.value)}
                  placeholder="Provide event details, speakers, or topics..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Location / Platform <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={eventFormLoc}
                  onChange={(e) => setEventFormLoc(e.target.value)}
                  placeholder="e.g. Trivandrum Public Library & Online Stream"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Event Dates & Time */}
              <div className="space-y-3 bg-gray-50/80 p-3.5 rounded-2xl border border-gray-200/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                      Start Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={eventStartDate}
                      onChange={(e) => {
                        const sVal = e.target.value;
                        setEventStartDate(sVal);
                        computeEventDateStrings(sVal, eventEndDate);
                      }}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={eventEndDate}
                      min={eventStartDate || undefined}
                      onChange={(e) => {
                        const eVal = e.target.value;
                        setEventEndDate(eVal);
                        computeEventDateStrings(eventStartDate, eVal);
                      }}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                    Time / Timing
                  </label>
                  <input
                    type="text"
                    value={eventFormTime}
                    onChange={(e) => setEventFormTime(e.target.value)}
                    placeholder="e.g. 04:00 PM or 10:00 AM – 05:00 PM daily"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                  />
                </div>
              </div>

              {/* Event Admission & Pricing (Free vs Paid) */}
              <div className="bg-gray-50/80 p-4 rounded-2xl border border-gray-200/80 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-950 uppercase tracking-wider">
                    Event Admission & Pricing
                  </label>
                  <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                    Specify whether this event is free or requires a paid ticket registration.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEventFormIsPaid(false);
                      setEventFormPrice("");
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left cursor-pointer transition ${
                      !eventFormIsPaid
                        ? "bg-white border-black ring-1 ring-black shadow-xs"
                        : "bg-white/60 border-gray-200 hover:bg-white text-gray-600"
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      !eventFormIsPaid ? "border-black" : "border-gray-300"
                    }`}>
                      {!eventFormIsPaid && <div className="w-2 h-2 rounded-full bg-black" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">Free Event</div>
                      <div className="text-[10px] text-gray-500">Free Admission</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEventFormIsPaid(true);
                      if (!eventFormPrice) setEventFormPrice("199");
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left cursor-pointer transition ${
                      eventFormIsPaid
                        ? "bg-amber-50/50 border-amber-600 ring-1 ring-amber-600 shadow-xs"
                        : "bg-white/60 border-gray-200 hover:bg-white text-gray-600"
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      eventFormIsPaid ? "border-amber-600" : "border-gray-300"
                    }`}>
                      {eventFormIsPaid && <div className="w-2 h-2 rounded-full bg-amber-600" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-amber-950">Paid Event</div>
                      <div className="text-[10px] text-amber-700">Online PayU Ticket</div>
                    </div>
                  </button>
                </div>

                {eventFormIsPaid && (
                  <div className="pt-2 animate-in fade-in">
                    <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                      Ticket Price (₹ INR) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">₹</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        required={eventFormIsPaid}
                        value={eventFormPrice}
                        onChange={(e) => setEventFormPrice(e.target.value)}
                        placeholder="e.g. 199 or 499"
                        className="w-full pl-8 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-900 outline-none focus:border-black shadow-xs"
                      />
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1 font-medium">
                      Attendees will be prompted to pay this amount via PayU during event registration.
                    </p>
                  </div>
                )}
              </div>

              {/* Cover & Gallery Images / Video Option */}
              {eventFormType === "PAST_ARCHIVE" ? (
                <div className="space-y-4">
                  {/* Media Format Selector: Photo Gallery vs YouTube Video */}
                  <div>
                    <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider flex items-center justify-between">
                      <span>Archive Media Format <span className="text-rose-500">*</span></span>
                      <span className="text-[10px] font-normal text-gray-500 lowercase">(select only one format)</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-2xl">
                      <button
                        type="button"
                        onClick={() => {
                          setPastArchiveMediaType("IMAGES");
                          setEventFormVideoUrl("");
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          pastArchiveMediaType === "IMAGES"
                            ? "bg-white text-gray-900 shadow-xs"
                            : "text-gray-500 hover:text-gray-900"
                        }`}
                      >
                        <Images className="w-3.5 h-3.5" />
                        <span>Photo Gallery</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPastArchiveMediaType("VIDEO");
                          setEventFormImages([]);
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          pastArchiveMediaType === "VIDEO"
                            ? "bg-white text-gray-900 shadow-xs"
                            : "text-gray-500 hover:text-gray-900"
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
                        <span>YouTube Video</span>
                      </button>
                    </div>
                  </div>

                  {pastArchiveMediaType === "IMAGES" ? (
                    <div>
                      <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                        Past Archive Images Gallery <span className="text-rose-500">*</span>
                      </label>
                      <p className="text-[11px] text-gray-500 mb-2">
                        Upload photos from the past event. Click an image to set it as the primary cover.
                      </p>

                      {/* Uploaded Thumbnails Grid */}
                      {eventFormImages.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mb-3">
                          {eventFormImages.map((imgUrl, idx) => {
                            const isCover = eventFormImage === imgUrl || (!eventFormImage && idx === 0);
                            return (
                              <div
                                key={idx}
                                onClick={() => setEventFormImage(imgUrl)}
                                className={`relative rounded-xl overflow-hidden border cursor-pointer h-24 bg-gray-50 group transition-all ${
                                  isCover ? "border-amber-500 ring-2 ring-amber-500/30" : "border-gray-200 hover:border-gray-400"
                                }`}
                              >
                                <img
                                  src={imgUrl.startsWith("/") ? `${API_BASE_URL.replace(/\/api$/, "")}${imgUrl}` : imgUrl}
                                  alt={`Past event image ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                {isCover && (
                                  <span className="absolute bottom-1 left-1 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">
                                    Cover
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const updated = eventFormImages.filter((_, i) => i !== idx);
                                    setEventFormImages(updated);
                                    if (eventFormImage === imgUrl) {
                                      setEventFormImage(updated[0] || "");
                                    }
                                  }}
                                  className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer"
                                  title="Remove image"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* File Drop Area for Multiple */}
                      <label className="border-2 border-dashed border-gray-200 hover:border-black rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-gray-50">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleEventImageUpload}
                          disabled={uploadingEventImage}
                          className="hidden"
                        />
                        <div className="text-center flex flex-col items-center">
                          <Upload className="w-5 h-5 text-gray-400 mb-1.5" />
                          <span className="text-xs font-bold text-gray-900">
                            {uploadingEventImage ? "Uploading Images..." : "Select Images from Device (Multiple Allowed)"}
                          </span>
                          <p className="text-[10px] text-gray-500 mt-1">PNG, JPG, WEBP up to 5MB each</p>
                        </div>
                      </label>
                      {eventFormImages.length === 0 && !eventFormImage && (
                        <p className="text-[11px] text-rose-500 mt-1 font-medium">
                          * At least one cover image is required for Photo Gallery Archive.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Play className="w-3.5 h-3.5 text-rose-600 fill-rose-600" /> YouTube URL <span className="text-rose-500">*</span>
                          </span>
                        </label>
                        <input
                          type="url"
                          value={eventFormVideoUrl}
                          onChange={(e) => setEventFormVideoUrl(e.target.value)}
                          placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                        />
                        <p className="text-[10px] text-gray-400 mt-1">
                          Creates a watchable video card with a play button in the Past Events archive.
                        </p>
                      </div>

                      {/* Optional Custom Cover or YouTube Thumbnail Preview */}
                      <div>
                        <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                          Video Cover Thumbnail <span className="text-[10px] font-normal text-gray-400 normal-case">(Optional - defaults to YouTube cover)</span>
                        </label>
                        {eventFormImage ? (
                          <div className="relative rounded-2xl overflow-hidden border border-gray-200 h-32 bg-gray-50 flex items-center justify-center group">
                            <img
                              src={eventFormImage.startsWith("/") ? `${API_BASE_URL.replace(/\/api$/, "")}${eventFormImage}` : eventFormImage}
                              alt="Custom Video Cover"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setEventFormImage("")}
                              className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer"
                              title="Remove custom cover"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : eventFormVideoUrl.trim() ? (
                          <div className="relative rounded-2xl overflow-hidden border border-gray-200 h-32 bg-gray-900 flex items-center justify-center">
                            <img
                              src={getYouTubeThumbnail(eventFormVideoUrl)}
                              alt="YouTube Thumbnail"
                              className="w-full h-full object-cover opacity-80"
                            />
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <div className="w-10 h-10 rounded-full bg-rose-600 text-white flex items-center justify-center pl-0.5 shadow-lg">
                                <Play className="w-5 h-5 fill-white" />
                              </div>
                            </div>
                            <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] font-medium px-2 py-0.5 rounded">
                              Auto YouTube Thumbnail
                            </span>
                          </div>
                        ) : (
                          <label className="border border-dashed border-gray-200 hover:border-black rounded-xl p-3 flex items-center justify-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-gray-50">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleEventImageUpload}
                              disabled={uploadingEventImage}
                              className="hidden"
                            />
                            <span className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
                              <Upload className="w-3.5 h-3.5 text-gray-500" />
                              <span>{uploadingEventImage ? "Uploading..." : "Upload Custom Cover (or leave empty for YouTube thumbnail)"}</span>
                            </span>
                          </label>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                    Event Cover Image {eventFormType === "WORKSHOP" && <span className="text-rose-500">*</span>}
                  </label>
                  {eventFormImage ? (
                    <div className="relative rounded-2xl overflow-hidden border border-gray-200 h-40 bg-gray-50 flex items-center justify-center group">
                      <img
                        src={eventFormImage.startsWith("/") ? `${API_BASE_URL.replace(/\/api$/, "")}${eventFormImage}` : eventFormImage}
                        alt="Event Cover"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEventFormImage("");
                          setEventFormImages([]);
                        }}
                        className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer"
                        title="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="border-2 border-dashed border-gray-200 hover:border-black rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-gray-50">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEventImageUpload}
                        disabled={uploadingEventImage}
                        className="hidden"
                      />
                      <div className="text-center flex flex-col items-center">
                        <Upload className="w-5 h-5 text-gray-400 mb-1.5" />
                        <span className="text-xs font-bold text-gray-900">
                          {uploadingEventImage ? "Uploading Image..." : "Select Cover Image"}
                        </span>
                        <p className="text-[10px] text-gray-500 mt-1">PNG, JPG, WEBP up to 5MB</p>
                      </div>
                    </label>
                  )}
                  {eventFormType === "WORKSHOP" && !eventFormImage && (
                    <p className="text-[11px] text-rose-500 mt-1 font-medium">
                      * Cover image is required for Workshop events.
                    </p>
                  )}
                </div>
              )}

              {/* Published Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="event-publish-checkbox"
                  checked={eventFormPublished}
                  onChange={(e) => setEventFormPublished(e.target.checked)}
                  className="w-4 h-4 rounded text-black focus:ring-black cursor-pointer"
                />
                <label htmlFor="event-publish-checkbox" className="text-xs font-bold text-gray-900 cursor-pointer">
                  Publish Immediately on Events Page
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowAddEventModal(false);
                    resetEventForm();
                  }}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submittingEvent || !eventFormTitle.trim() || !eventFormDesc.trim()}
                  className="px-6 py-2"
                >
                  {submittingEvent ? "Saving..." : editingEventId ? "Update Event" : "Create Event"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Registrations Modal for Editorial Team */}
      {showRegistrationsModal && selectedEventForReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-2xl bg-white rounded-[28px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Attendee Registrations
                </span>
                <h3 className="text-xl font-bold text-gray-950 mt-1">{selectedEventForReg.title}</h3>
              </div>
              <button
                onClick={() => {
                  setShowRegistrationsModal(false);
                  setSelectedEventForReg(null);
                  setRegistrationsList([]);
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingRegistrations ? (
              <div className="py-12 text-center text-xs font-semibold text-gray-500">Loading attendee registrations...</div>
            ) : registrationsList.length === 0 ? (
              <div className="py-12 text-center text-xs font-semibold text-gray-500 bg-gray-50 rounded-2xl border border-gray-100 p-6">
                No user registrations recorded yet for this event.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-500 font-medium pb-2 border-b border-gray-100">
                  <span>
                    Total Attendees: <strong className="text-gray-900">{registrationsList.length}</strong>
                  </span>
                  <button
                    onClick={() => {
                      const csvHeader = "Name,Email,Phone,Admission Type,Amount,Payment Status,Txn ID,Notes,Registered At\n";
                      const csvRows = registrationsList
                        .map(
                          (r) =>
                            `"${r.name}","${r.email}","${r.phone || ""}","${r.isPaid ? "PAID" : "FREE"}","${r.amount ?? (r.isPaid ? selectedEventForReg.price : 0)}","${r.paymentStatus || (r.isPaid ? "COMPLETED" : "FREE")}","${r.txnId || ""}","${(r.notes || "").replace(/"/g, '""')}","${new Date(r.createdAt).toLocaleString()}"`,
                        )
                        .join("\n");
                      const blob = new Blob([csvHeader + csvRows], { type: "text/csv" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `registrations-${selectedEventForReg.id}.csv`;
                      a.click();
                    }}
                    className="px-3 py-1 bg-gray-100 hover:bg-black hover:text-white text-gray-900 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>

                <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden">
                  {registrationsList.map((reg) => (
                    <div key={reg.id} className="p-4 bg-white hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-gray-950">{reg.name}</div>
                          <div className="text-xs text-gray-600 font-medium mt-0.5">
                            {reg.email} {reg.phone ? `• ${reg.phone}` : ""}
                          </div>
                          {reg.notes && (
                            <div className="text-xs text-gray-500 bg-amber-50 border border-amber-200/60 p-2 rounded-xl mt-2 font-normal flex items-start gap-1.5">
                              <MessageSquare className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                              <span>&quot;{reg.notes}&quot;</span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {reg.isPaid ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Paid: ₹{reg.amount ?? selectedEventForReg.price ?? 0}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                              Free Entry
                            </span>
                          )}
                          {reg.txnId && (
                            <span className="text-[9px] font-mono text-gray-500 max-w-[140px] truncate" title={reg.txnId}>
                              Txn: {reg.txnId}
                            </span>
                          )}
                          <span className="text-[10px] text-gray-400 font-mono whitespace-nowrap">{new Date(reg.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Move to Past Archive Modal with Image Picker */}
      {showArchiveModal && selectedEventForArchive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-md bg-white rounded-[28px] p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div>
                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Move to Past Archive
                </span>
                <h3 className="text-xl font-bold text-gray-950 mt-1 leading-snug">{selectedEventForArchive.title}</h3>
              </div>
              <button
                onClick={() => {
                  setShowArchiveModal(false);
                  setSelectedEventForArchive(null);
                  setArchiveImage("");
                  setArchiveImages([]);
                  setArchiveVideoUrl("");
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmArchive} className="space-y-4">
              <p className="text-xs text-gray-600 leading-relaxed">
                Upload photos from the event to feature in the <strong>Past Event Archive</strong>. Select an image to set it as the primary cover. <strong className="text-rose-600">Cover image is required.</strong>
              </p>

              {/* Archive Media Format Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider flex items-center justify-between">
                  <span>Archive Media Format <span className="text-rose-500">*</span></span>
                  <span className="text-[10px] font-normal text-gray-500 lowercase">(choose only one)</span>
                </label>
                <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setArchiveMediaType("IMAGES");
                      setArchiveVideoUrl("");
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      archiveMediaType === "IMAGES"
                        ? "bg-white text-gray-900 shadow-xs"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    <Images className="w-3.5 h-3.5" />
                    <span>Photo Gallery</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setArchiveMediaType("VIDEO");
                      setArchiveImages([]);
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      archiveMediaType === "VIDEO"
                        ? "bg-white text-gray-900 shadow-xs"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
                    <span>YouTube Video</span>
                  </button>
                </div>
              </div>

            {archiveMediaType === "IMAGES" ? (
              /* Archive Gallery & Cover Image Upload */
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Archive Images Gallery <span className="text-rose-500">*</span>
                </label>

                {/* Uploaded Thumbnails Grid */}
                {archiveImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-3">
                    {archiveImages.map((url, idx) => {
                      const isCover = archiveImage === url || (!archiveImage && idx === 0);
                      return (
                        <div
                          key={idx}
                          onClick={() => setArchiveImage(url)}
                          className={`relative rounded-xl overflow-hidden border cursor-pointer h-20 bg-gray-50 group transition-all ${
                            isCover ? "border-amber-500 ring-2 ring-amber-500/30" : "border-gray-200 hover:border-gray-400"
                          }`}
                        >
                          <img
                            src={url.startsWith("/") ? `${API_BASE_URL.replace(/\/api$/, "")}${url}` : url}
                            alt={`Archive image ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {isCover && (
                            <span className="absolute bottom-1 left-1 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const updated = archiveImages.filter((_, i) => i !== idx);
                              setArchiveImages(updated);
                              if (archiveImage === url) {
                                setArchiveImage(updated[0] || "");
                              }
                            }}
                            className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer"
                            title="Remove image"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* File Drop / Select Area */}
                <label className="border-2 border-dashed border-gray-200 hover:border-black rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-gray-50">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleArchiveImageUpload}
                    disabled={uploadingArchiveImage}
                    className="hidden"
                  />
                  <div className="text-center flex flex-col items-center">
                    <Upload className="w-5 h-5 text-gray-400 mb-1.5" />
                    <span className="text-xs font-bold text-gray-900">
                      {uploadingArchiveImage ? "Uploading Images..." : "Select Images for Archive (Multiple Allowed)"}
                    </span>
                    <p className="text-[10px] text-gray-500 mt-1">PNG, JPG, WEBP up to 5MB each</p>
                  </div>
                </label>
                {archiveImages.length === 0 && !archiveImage && (
                  <p className="text-[11px] text-rose-500 mt-1 font-medium">
                    * At least one cover image is required to move an event to Past Archive.
                  </p>
                )}
              </div>
            ) : (
              /* YouTube Video URL */
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Play className="w-3.5 h-3.5 text-rose-600 fill-rose-600" /> YouTube / Video URL <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      value={archiveVideoUrl}
                      onChange={(e) => setArchiveVideoUrl(e.target.value)}
                      placeholder="https://youtu.be/... or https://youtube.com/watch?v=..."
                      className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-medium outline-none focus:border-black shadow-xs transition-all"
                    />
                    <Video className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">This will display as a watchable video card with a play button in the archive.</p>
                </div>

                {/* Video Cover Image Option */}
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                    Video Cover Image <span className="text-[10px] font-normal text-gray-400 normal-case">(Optional - defaults to YouTube cover)</span>
                  </label>

                  {archiveImage ? (
                    <div className="relative rounded-2xl overflow-hidden border border-gray-200 h-32 bg-gray-50 flex items-center justify-center group">
                      <img
                        src={archiveImage.startsWith("/") ? `${API_BASE_URL.replace(/\/api$/, "")}${archiveImage}` : archiveImage}
                        alt="Custom Video Cover"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setArchiveImage("")}
                        className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer"
                        title="Remove custom cover"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-xs">
                        Custom Cover
                      </span>
                    </div>
                  ) : archiveVideoUrl.trim() ? (
                    <div className="space-y-2">
                      <div className="relative rounded-2xl overflow-hidden border border-gray-200 h-32 bg-gray-900 flex items-center justify-center">
                        <img
                          src={getYouTubeThumbnail(archiveVideoUrl)}
                          alt="YouTube Thumbnail"
                          className="w-full h-full object-cover opacity-80"
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-10 h-10 rounded-full bg-rose-600 text-white flex items-center justify-center pl-0.5 shadow-lg">
                            <Play className="w-5 h-5 fill-white" />
                          </div>
                        </div>
                        <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] font-medium px-2 py-0.5 rounded">
                          Auto YouTube Thumbnail
                        </span>
                      </div>
                      <label className="border border-dashed border-gray-200 hover:border-black rounded-xl p-2.5 flex items-center justify-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-gray-50 text-center">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleArchiveImageUpload}
                          disabled={uploadingArchiveImage}
                          className="hidden"
                        />
                        <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-gray-500" />
                          <span>{uploadingArchiveImage ? "Uploading..." : "Upload Custom Cover Image"}</span>
                        </span>
                      </label>
                    </div>
                  ) : (
                    <label className="border-2 border-dashed border-gray-200 hover:border-black rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-gray-50 text-center">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleArchiveImageUpload}
                        disabled={uploadingArchiveImage}
                        className="hidden"
                      />
                      <div className="text-center flex flex-col items-center">
                        <Upload className="w-5 h-5 text-gray-400 mb-1.5" />
                        <span className="text-xs font-bold text-gray-900">
                          {uploadingArchiveImage ? "Uploading Cover..." : "Upload Custom Cover Image"}
                        </span>
                        <p className="text-[10px] text-gray-500 mt-1">PNG, JPG, WEBP up to 5MB (or leave empty to use YouTube thumbnail)</p>
                      </div>
                    </label>
                  )}
                </div>
              </div>
            )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowArchiveModal(false);
                    setSelectedEventForArchive(null);
                    setArchiveImage("");
                    setArchiveImages([]);
                    setArchiveVideoUrl("");
                  }}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={archivingEvent || uploadingArchiveImage || (archiveImages.length === 0 && !archiveImage.trim())}
                  className="px-6 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white border-none cursor-pointer"
                >
                  {archivingEvent ? "Archiving..." : "Confirm & Move to Archive"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Book Release Modal */}
      {showAddBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-lg bg-white rounded-[28px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h3 className="text-xl font-bold text-gray-950">{editingBookId ? "Edit Book Release" : "Add Book Release"}</h3>
              <button
                onClick={() => {
                  setShowAddBookModal(false);
                  resetBookForm();
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Book Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={bookFormTitle}
                  onChange={(e) => setBookFormTitle(e.target.value)}
                  placeholder="e.g. Before Darkness Falls"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Author <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={bookFormAuthor}
                  onChange={(e) => setBookFormAuthor(e.target.value)}
                  placeholder="e.g. By Priyanka Menon"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Book Cover Image
                </label>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      id="book-cover-upload"
                      accept="image/*"
                      onChange={handleBookCoverUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="book-cover-upload"
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-semibold cursor-pointer transition-colors flex items-center gap-2 border border-gray-200"
                    >
                      {uploadingBookCover ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-gray-600" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 text-gray-600" />
                          <span>Upload Cover Image</span>
                        </>
                      )}
                    </label>
                    <span className="text-xs text-gray-400">or paste URL below</span>
                  </div>
                  <input
                    type="url"
                    value={bookFormCoverImage}
                    onChange={(e) => setBookFormCoverImage(e.target.value)}
                    placeholder="https://example.com/cover.jpg or /uploads/..."
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                  />
                  {bookFormCoverImage && (
                    <div className="relative w-20 h-28 rounded-xl overflow-hidden border border-gray-200 shadow-xs mt-2 bg-gray-100">
                      <Image
                        src={formatAssetUrl(bookFormCoverImage)}
                        alt="Cover Preview"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">Link (Opens in new tab)</label>
                <input
                  type="url"
                  value={bookFormPreorderLink}
                  onChange={(e) => setBookFormPreorderLink(e.target.value)}
                  placeholder="https://amazon.com/..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="book-publish-checkbox"
                  checked={bookFormPublished}
                  onChange={(e) => setBookFormPublished(e.target.checked)}
                  className="w-4 h-4 rounded text-black focus:ring-black cursor-pointer"
                />
                <label htmlFor="book-publish-checkbox" className="text-xs font-bold text-gray-900 cursor-pointer">
                 Homepage Showcase
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowAddBookModal(false);
                    resetBookForm();
                  }}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submittingBook || uploadingBookCover || !bookFormTitle.trim() || !bookFormAuthor.trim()}
                  className="px-6 py-2"
                >
                  {submittingBook ? "Saving..." : editingBookId ? "Update Book" : "Create Book"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Book Details & Full Description Popup Modal */}
      {viewingBookModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in font-poppins"
          onClick={() => setViewingBookModal(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="bg-[#F5EDFF] text-[#8122DB] px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0">
                    {viewingBookModal.editionTag || "Print Edition"}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                      viewingBookModal.isPublished ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {viewingBookModal.isPublished ? "Published" : "Draft"}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-950 tracking-tight leading-snug">{viewingBookModal.title}</h3>
                <p className="text-sm font-medium text-gray-500 mt-1">{viewingBookModal.author}</p>
              </div>

              <button
                type="button"
                onClick={() => setViewingBookModal(null)}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Full Description */}
            <div>
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">About This Book</h4>
              <p className="text-sm sm:text-base text-gray-800 leading-relaxed font-normal whitespace-pre-line">{viewingBookModal.description}</p>
            </div>

            {/* Modal Footer */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setViewingBookModal(null)}
                className="px-5 py-2.5 rounded-full border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Close
              </button>
              {viewingBookModal.preorderLink && (
                <a
                  href={viewingBookModal.preorderLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#6940AF] hover:bg-[#563493] text-white py-2.5 px-6 rounded-full text-sm font-medium inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <span>Link</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Media Video Modal */}
      {showAddMediaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-lg bg-white rounded-[28px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <h3 className="text-xl font-bold text-gray-950">{editingMediaId ? "Edit Media Video" : "Add Media Video"}</h3>
              <button
                onClick={() => {
                  setShowAddMediaModal(false);
                  resetMediaForm();
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedia} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Video Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={mediaFormTitle}
                  onChange={(e) => setMediaFormTitle(e.target.value)}
                  placeholder="e.g. Sambhashanangal"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={mediaFormCategory}
                  onChange={(e) => setMediaFormCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs cursor-pointer"
                >
                  <option value="interviews">Interviews</option>
                  <option value="discussions">Discussions & Debates</option>
                  <option value="cultural">Cultural Programmes</option>
                  <option value="recordings">Event Recordings</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  YouTube Video Link <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={mediaFormYoutubeUrl}
                  onChange={(e) => setMediaFormYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
                <p className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Thumbnail auto-generated directly from YouTube ID (No image upload required).</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1 uppercase tracking-wider">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={mediaFormDesc}
                  onChange={(e) => setMediaFormDesc(e.target.value)}
                  placeholder="Unraveling Malayalam literature, art, and heritage through candid dialogues..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="media-publish-checkbox"
                    checked={mediaFormPublished}
                    onChange={(e) => setMediaFormPublished(e.target.checked)}
                    className="w-4 h-4 rounded text-black focus:ring-black cursor-pointer"
                  />
                  <label htmlFor="media-publish-checkbox" className="text-xs font-bold text-gray-900 cursor-pointer">
                    Publish Immediately on Media Showcase Page
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="media-featured-checkbox"
                    checked={mediaFormFeatured}
                    onChange={(e) => setMediaFormFeatured(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  <label htmlFor="media-featured-checkbox" className="text-xs font-bold text-gray-900 cursor-pointer">
                    ★ Feature on Homepage (Display in Featured Video section)
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowAddMediaModal(false);
                    resetMediaForm();
                  }}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submittingMedia || !mediaFormTitle.trim() || !mediaFormYoutubeUrl.trim() || !mediaFormDesc.trim()}
                  className="px-6 py-2"
                >
                  {submittingMedia ? "Saving..." : editingMediaId ? "Update Video" : "Create Video"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Masika Edition Flipbook Modal */}
      {openFlipbookEdition && (
        <EditionFlipbook
          pdfUrl={openFlipbookEdition.id ? `/api/editions/${openFlipbookEdition.id}/read-pdf` : openFlipbookEdition.pdfUrl}
          title={openFlipbookEdition.title}
          onClose={() => setOpenFlipbookEdition(null)}
        />
      )}

      {/* Register New Author Modal */}
      {registerAuthorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-lg bg-white rounded-[28px] p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#E4F953] text-[#040706] flex items-center justify-center font-bold shadow-xs">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-950">Register New Author</h3>
                  <p className="text-xs text-gray-500">Create or elevate an author profile on the AKAM Digital platform.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRegisterAuthorModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAuthorSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                  Author Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={authorFormName}
                  onChange={(e) => setAuthorFormName(e.target.value)}
                  placeholder="e.g. Madhavan Nair"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={authorFormEmail}
                  onChange={(e) => setAuthorFormEmail(e.target.value)}
                  placeholder="author@akamdigital.com"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Phone Number</label>
                <input
                  type="tel"
                  value={authorFormPhone}
                  onChange={(e) => setAuthorFormPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Author Bio / Summary</label>
                <textarea
                  rows={3}
                  value={authorFormBio}
                  onChange={(e) => setAuthorFormBio(e.target.value)}
                  placeholder="Acclaimed novelist, essayist, and contributor to Masika Journal..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Avatar Upload */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Profile Avatar Picture</label>
                <div className="flex items-center gap-3">
                  {authorFormAvatarPreview ? (
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gray-300 shadow-xs shrink-0 bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={authorFormAvatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 font-bold text-sm shrink-0">
                      {authorFormName ? authorFormName[0].toUpperCase() : "A"}
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => authorAvatarInputRef.current?.click()}
                    className="text-xs border border-gray-300 font-semibold cursor-pointer shadow-xs"
                  >
                    {authorFormAvatarPreview ? "Change Picture" : "Upload Picture"}
                  </Button>
                  <input
                    ref={authorAvatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        setAuthorFormAvatarFile(file);
                        setAuthorFormAvatarPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="author-featured-checkbox"
                    checked={authorFormIsFeatured}
                    onChange={(e) => setAuthorFormIsFeatured(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <label htmlFor="author-featured-checkbox" className="text-xs font-bold text-gray-900 cursor-pointer">
                    ★ Feature Author on Masika Journal Showcase
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-700">Display Priority (#):</span>
                  <input
                    type="number"
                    min="0"
                    value={authorFormSortOrder}
                    onChange={(e) => setAuthorFormSortOrder(parseInt(e.target.value, 10) || 0)}
                    className="w-20 px-3 py-1 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-center text-gray-900 outline-none focus:border-black shadow-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setRegisterAuthorModalOpen(false)}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={savingAuthor || !authorFormName.trim() || !authorFormEmail.trim()}
                  className="px-6 py-2.5 text-xs font-semibold cursor-pointer shadow-xs"
                >
                  {savingAuthor ? "Registering..." : "Register Author"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Author / User Details & Settings Modal */}
      {authorDetailsModalOpen && viewingAuthorDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in font-poppins"
          onClick={() => {
            setAuthorDetailsModalOpen(false);
            setViewingAuthorDetails(null);
          }}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative w-14 h-14 rounded-full overflow-hidden bg-gray-900 text-white flex items-center justify-center font-bold text-lg shrink-0 border border-gray-200 shadow-xs">
                  {viewingAuthorDetails.avatarUrl ? (
                    <Image src={viewingAuthorDetails.avatarUrl} alt="Avatar" fill className="object-cover" unoptimized />
                  ) : (
                    <span>{(viewingAuthorDetails.name || viewingAuthorDetails.email)[0].toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold text-gray-950 truncate leading-tight">
                      {viewingAuthorDetails.name || "No name set"}
                    </h3>
                    <span
                      className={`font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shadow-2xs shrink-0 ${
                        viewingAuthorDetails.role === "ADMIN"
                          ? "bg-rose-100 text-rose-800 border-rose-300"
                          : viewingAuthorDetails.role === "EDITOR"
                            ? "bg-amber-100 text-amber-800 border-amber-300"
                            : viewingAuthorDetails.role === "MODERATOR"
                              ? "bg-sky-100 text-sky-800 border-sky-300"
                              : viewingAuthorDetails.role === "AUTHOR"
                                ? "bg-[#E4F953] text-[#040706] border-lime-400"
                                : "bg-gray-100 text-gray-700 border-gray-300"
                      }`}
                    >
                      {viewingAuthorDetails.role}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-0.5">{viewingAuthorDetails.email}</p>
                  {viewingAuthorDetails.phone && (
                    <p className="text-xs text-gray-700 font-medium truncate mt-0.5 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-gray-400 shrink-0" />
                      <span>{viewingAuthorDetails.phone}</span>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAuthorDetailsModalOpen(false);
                  setViewingAuthorDetails(null);
                }}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Author Bio Section */}
            <div className="bg-gray-50/80 border border-gray-200/80 rounded-2xl p-4 space-y-1.5 text-xs">
              <span className="font-bold text-gray-700 uppercase tracking-wider text-[10px] block">Author Biography</span>
              <p className="text-gray-700 leading-relaxed font-normal italic">
                {viewingAuthorDetails.bio || "No biography provided yet for this profile."}
              </p>
              <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[11px] text-gray-500">
                <span>Joined Date:</span>
                <span className="font-semibold text-gray-700">
                  {viewingAuthorDetails.createdAt
                    ? new Date(viewingAuthorDetails.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
            </div>

            {/* Settings & Configuration Cards */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                Author Permissions & Showcase Settings
              </h4>

              {/* Role Tier Selector */}
              <div className="flex items-center justify-between p-3.5 bg-white border border-gray-200 rounded-2xl shadow-xs">
                <div>
                  <p className="text-xs font-bold text-gray-900">Platform Role Tier</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">Controls dashboard & submission permissions</p>
                </div>
                <select
                  value={viewingAuthorDetails.role}
                  onChange={(e) => handleRoleChange(viewingAuthorDetails.id, e.target.value)}
                  className={`font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-xl border outline-none cursor-pointer shadow-xs transition-all ${
                    viewingAuthorDetails.role === "ADMIN"
                      ? "bg-rose-100 text-rose-800 border-rose-300"
                      : viewingAuthorDetails.role === "EDITOR"
                        ? "bg-amber-100 text-amber-800 border-amber-300"
                        : viewingAuthorDetails.role === "MODERATOR"
                          ? "bg-sky-100 text-sky-800 border-sky-300"
                          : viewingAuthorDetails.role === "AUTHOR"
                            ? "bg-[#E4F953] text-[#040706] border-lime-400"
                            : "bg-gray-100 text-gray-700 border-gray-300"
                  }`}
                >
                  <option value="READER">READER</option>
                  <option value="AUTHOR">AUTHOR</option>
                  <option value="EDITOR">EDITOR</option>
                  <option value="MODERATOR">MODERATOR</option>
                </select>
              </div>

              {/* Masika Featured Author */}
              {viewingAuthorDetails.role === "AUTHOR" && (
                <div className="flex items-center justify-between p-3.5 bg-white border border-gray-200 rounded-2xl shadow-xs">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                      <p className="text-xs font-bold text-gray-900">Masika Featured Author</p>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">Spotlight author in the Masika Journal showcase</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleFeaturedAuthor(viewingAuthorDetails.id)}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer shadow-xs transition-all inline-flex items-center gap-1.5 ${
                      viewingAuthorDetails.isFeatured
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200"
                        : "bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200"
                    }`}
                  >
                    {viewingAuthorDetails.isFeatured ? "★ Featured" : "+ Feature"}
                  </button>
                </div>
              )}

              {/* Shadow Ban */}
              {viewingAuthorDetails.role === "AUTHOR" && (
                <div className="flex items-center justify-between p-3.5 bg-white border border-gray-200 rounded-2xl shadow-xs">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-rose-600" />
                      <p className="text-xs font-bold text-gray-900">Shadow Ban Status</p>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">Hides all authored works and profile from public view</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleShadowBan(viewingAuthorDetails.id)}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold cursor-pointer shadow-xs transition-all inline-flex items-center gap-1.5 ${
                      viewingAuthorDetails.isShadowBanned
                        ? "bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200"
                        : "bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200"
                    }`}
                  >
                    {viewingAuthorDetails.isShadowBanned ? "Shadow Banned" : "Active (Visible)"}
                  </button>
                </div>
              )}

              {/* Display Priority Order */}
              {viewingAuthorDetails.role === "AUTHOR" && (
                <div className="flex items-center justify-between p-3.5 bg-white border border-gray-200 rounded-2xl shadow-xs">
                  <div>
                    <p className="text-xs font-bold text-gray-900">Display Priority Ranking (#)</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">Higher number ranks higher in author directory</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={modalPriorityInput}
                      onChange={(e) => setModalPriorityInput(parseInt(e.target.value, 10) || 0)}
                      className="w-16 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-center text-gray-900 outline-none focus:border-black shadow-xs"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSortOrderChange(viewingAuthorDetails.id, modalPriorityInput)}
                      className="h-8 px-3 text-xs font-semibold rounded-full border border-gray-300 shadow-xs cursor-pointer"
                    >
                      Save
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Footer */}
            <div className="flex items-center justify-between gap-2 pt-4 border-t border-gray-100 flex-wrap">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Edit3 className="w-3.5 h-3.5" />}
                  iconPosition="left"
                  onClick={() => {
                    const target = viewingAuthorDetails;
                    setAuthorDetailsModalOpen(false);
                    setViewingAuthorDetails(null);
                    handleOpenEditAuthor(target);
                  }}
                  className="h-9 px-3.5 rounded-full text-xs font-semibold border border-gray-300 shadow-xs cursor-pointer"
                >
                  Edit Profile
                </Button>
                {viewingAuthorDetails.role === "AUTHOR" && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<PenLine className="w-3.5 h-3.5" />}
                    iconPosition="left"
                    onClick={() => {
                      const target = viewingAuthorDetails;
                      setAuthorDetailsModalOpen(false);
                      setViewingAuthorDetails(null);
                      setEditingCatalogStory(null);
                      setAddSubmissionAuthorTarget(target);
                      setAddSubmissionType("STORY");
                      setAddSubmissionTitle("");
                      setAddSubmissionDescription("");
                      setAddSubmissionVideoUrl("");
                      setAddSubmissionVideoDuration(null);
                      setAddSubmissionVideoDurationSeconds(null);
                      setAddSubmissionVideoDurationError(null);
                      setCheckingAddSubmissionVideoDuration(false);
                      setAddSubmissionPaintingFile(null);
                      setAddSubmissionPaintingPreview(null);
                      resetAddSubmissionPaintingState();
                      setAddSubmissionError(null);
                      setAddSubmissionModalOpen(true);
                    }}
                    className="h-9 px-3.5 rounded-full text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    Start Writing
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  iconPosition="left"
                  onClick={() => {
                    const target = viewingAuthorDetails;
                    setAuthorDetailsModalOpen(false);
                    setViewingAuthorDetails(null);
                    handleOpenDeleteAuthor(target);
                  }}
                  className="h-9 px-3.5 rounded-full text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 shadow-xs cursor-pointer"
                >
                  Delete
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAuthorDetailsModalOpen(false);
                    setViewingAuthorDetails(null);
                  }}
                  className="h-9 px-4 rounded-full text-xs font-semibold border border-gray-300 text-gray-700 hover:bg-gray-100 cursor-pointer shadow-xs"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Author / User Modal */}
      {editAuthorModalOpen && editingAuthorTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-lg bg-white rounded-[28px] p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-6">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#E4F953] text-[#040706] flex items-center justify-center font-bold shadow-xs">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-950">Edit Author Profile</h3>
                  <p className="text-xs text-gray-500">Update account details, role permissions, and showcase priority.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditAuthorModalOpen(false);
                  setEditingAuthorTarget(null);
                }}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateAuthorSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={authorEditName}
                  onChange={(e) => setAuthorEditName(e.target.value)}
                  placeholder="e.g. Madhavan Nair"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={authorEditEmail}
                    onChange={(e) => setAuthorEditEmail(e.target.value)}
                    placeholder="author@akamdigital.com"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Phone Number</label>
                  <input
                    type="tel"
                    value={authorEditPhone}
                    onChange={(e) => setAuthorEditPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Role Tier</label>
                  <select
                    value={authorEditRole}
                    onChange={(e) => setAuthorEditRole(e.target.value as any)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black shadow-xs cursor-pointer"
                  >
                    <option value="READER">READER</option>
                    <option value="AUTHOR">AUTHOR</option>
                    <option value="EDITOR">EDITOR</option>
                    <option value="MODERATOR">MODERATOR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Author Bio / Summary</label>
                <textarea
                  rows={3}
                  value={authorEditBio}
                  onChange={(e) => setAuthorEditBio(e.target.value)}
                  placeholder="Acclaimed novelist, essayist, and contributor to Masika Journal..."
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              {/* Avatar Upload */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">Profile Avatar Picture</label>
                <div className="flex items-center gap-3">
                  {authorEditAvatarPreview ? (
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gray-300 shadow-xs shrink-0 bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={authorEditAvatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 font-bold text-sm shrink-0">
                      {authorEditName ? authorEditName[0].toUpperCase() : "A"}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => editAuthorAvatarInputRef.current?.click()}
                      className="text-xs border border-gray-300 font-semibold cursor-pointer shadow-xs"
                    >
                      {authorEditAvatarPreview ? "Change Picture" : "Upload Picture"}
                    </Button>
                    {authorEditAvatarPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthorEditAvatarFile(null);
                          setAuthorEditAvatarPreview(null);
                        }}
                        className="text-xs text-rose-600 hover:text-rose-700 font-semibold px-2 py-1 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    ref={editAuthorAvatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        setAuthorEditAvatarFile(file);
                        setAuthorEditAvatarPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </div>
              </div>

              {authorEditRole === "AUTHOR" && (
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="edit-author-featured-checkbox"
                      checked={authorEditIsFeatured}
                      onChange={(e) => setAuthorEditIsFeatured(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="edit-author-featured-checkbox" className="text-xs font-bold text-gray-900 cursor-pointer">
                      ★ Feature Author on Masika Journal Showcase
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-700">Display Priority (#):</span>
                    <input
                      type="number"
                      min="0"
                      value={authorEditSortOrder}
                      onChange={(e) => setAuthorEditSortOrder(parseInt(e.target.value, 10) || 0)}
                      className="w-20 px-3 py-1 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-center text-gray-900 outline-none focus:border-black shadow-xs"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1 mt-1 border-t border-rose-100">
                    <input
                      type="checkbox"
                      id="edit-author-shadowban-checkbox"
                      checked={authorEditIsShadowBanned}
                      onChange={(e) => setAuthorEditIsShadowBanned(e.target.checked)}
                      className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer accent-rose-600"
                    />
                    <label htmlFor="edit-author-shadowban-checkbox" className="text-xs font-bold text-rose-600 cursor-pointer flex items-center gap-1">
                      <EyeOff className="w-3.5 h-3.5" /> Shadow Ban Author — hides all works and public profile
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditAuthorModalOpen(false);
                    setEditingAuthorTarget(null);
                  }}
                  className="border border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={savingEditAuthor || !authorEditName.trim() || !authorEditEmail.trim()}
                  className="px-6 py-2.5 text-xs font-semibold cursor-pointer shadow-xs"
                >
                  {savingEditAuthor ? "Saving Changes..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Author / User Confirmation Modal */}
      {deleteAuthorModalOpen && deletingAuthorTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-md bg-white rounded-[28px] p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-xs">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-950">Delete User Account</h3>
                <p className="text-xs text-gray-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to permanently delete this user account? All associated stories, comments, bookmarks, and author profile details
              will be permanently removed.
            </p>

            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-gray-900 text-white flex items-center justify-center font-bold text-xs shrink-0 border border-gray-200">
                {deletingAuthorTarget.avatarUrl ? (
                  <Image src={deletingAuthorTarget.avatarUrl} alt="Avatar" fill className="object-cover" unoptimized />
                ) : (
                  <span>{(deletingAuthorTarget.name || deletingAuthorTarget.email)[0].toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-gray-900 text-sm truncate">{deletingAuthorTarget.name || "No name set"}</h4>
                <p className="text-xs text-gray-500 truncate">{deletingAuthorTarget.email}</p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg bg-gray-200 text-gray-700">
                {deletingAuthorTarget.role}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={deletingAuthorLoading}
                onClick={() => {
                  setDeleteAuthorModalOpen(false);
                  setDeletingAuthorTarget(null);
                }}
                className="border border-gray-300"
              >
                Cancel
              </Button>
              <button
                type="button"
                disabled={deletingAuthorLoading}
                onClick={handleConfirmDeleteAuthor}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {deletingAuthorLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Account
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Author Story Creation Studio Modal */}
      {authorStoryStudioOpen && storyAuthorTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-4xl bg-white rounded-[32px] p-5 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto flex flex-col space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
              <div>
                <span className="bg-[#E4F953] text-[#040706] font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-xl shadow-xs">
                  {editingCatalogStory ? "EDITING ARTICLE" : "WRITING STUDIO"}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-950 mt-1">
                  {editingCatalogStory
                    ? `Edit Article — ${storyAuthorTarget.name || storyAuthorTarget.email}`
                    : `Write Article for ${storyAuthorTarget.name || storyAuthorTarget.email}`}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {editingCatalogStory
                    ? "Update the title, category, description, cover image, or content. The publication status and URL remain unchanged."
                    : `Write articles, blogs, essays, or stories with rich text formatting, upload cover art, and publish on behalf of ${storyAuthorTarget.name || storyAuthorTarget.email}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthorStoryStudioOpen(false);
                  setEditingCatalogStory(null);
                }}
                className="p-2 text-gray-400 hover:text-black rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Cover Dropzone */}
            <div>
              <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
                Cover Image <span className="text-rose-500">*</span>
              </label>
              <div
                className="relative border-2 border-dashed border-gray-200 hover:border-gray-400 rounded-2xl p-4 bg-gray-50/50 flex flex-col items-center justify-center text-center cursor-pointer min-h-[160px] transition-all"
                onClick={() => authorCoverInputRef.current?.click()}
              >
                {storyStudioCoverPreview ? (
                  <div className="relative inline-flex items-center justify-center max-w-full rounded-xl overflow-hidden shadow-xs border border-gray-200 bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={storyStudioCoverPreview} alt="Cover Preview" className="block max-w-full max-h-[240px] w-auto h-auto object-contain" />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setStoryStudioCoverFile(null);
                        setStoryStudioCoverPreview(null);
                      }}
                      className="absolute top-2 right-2 z-10 text-xs py-1 px-2.5 shadow-md bg-white"
                    >
                      Change Cover
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <Upload className="w-6 h-6 text-gray-400 mb-2" />
                    <span className="text-xs font-semibold text-gray-900 mb-0.5">Click to upload cover image</span>
                    <span className="text-[11px] text-gray-400">PNG, JPG or WebP up to 5MB</span>
                  </div>
                )}
                <input
                  ref={authorCoverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const file = e.target.files[0];
                      setStoryStudioCoverFile(file);
                      setStoryStudioCoverPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </div>
            </div>

            {/* Title & Category Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider mb-1.5">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter a compelling title..."
                  value={storyStudioTitle}
                  onChange={(e) => setStoryStudioTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 outline-none focus:border-black shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider mb-1.5">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={storyStudioCategory}
                  onChange={(e) => setStoryStudioCategory(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black cursor-pointer shadow-xs"
                >
                  {(allPlatformCategories.length > 0 ? allPlatformCategories : categoriesList).length > 0 ? (
                    (allPlatformCategories.length > 0 ? allPlatformCategories : categoriesList).map((cat) => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))
                  ) : (
                    <>
                      <option value="Culture">Culture</option>
                      <option value="Fiction">Fiction</option>
                      <option value="Literature">Literature</option>
                      <option value="Non-Fiction">Non-Fiction</option>
                      <option value="Opinion">Opinion</option>
                      <option value="Poetry">Poetry</option>
                      <option value="Technology">Technology</option>
                      <option value="General">General</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="story-studio-description" className="block text-xs font-bold text-gray-900 uppercase tracking-wider mb-1.5">
                Description{" "}
                <span className="text-[10px] font-medium text-gray-400 lowercase">(optional)</span>
              </label>
              <textarea
                id="story-studio-description"
                rows={2}
                placeholder="Enter a brief summary or excerpt of the article (optional)..."
                value={storyStudioDescription}
                onChange={(e) => setStoryStudioDescription(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none focus:border-black shadow-xs resize-none"
              />
            </div>

            {/* Editor Toolbar & Canvas */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Button
                  type="button"
                  variant={storyStudioActiveTab === "write" ? "primary" : "secondary"}
                  size="sm"
                  icon={<Edit3 className="w-3.5 h-3.5" />}
                  iconPosition="left"
                  onClick={() => {
                    if (authorEditorRef.current && storyStudioContent && !authorEditorRef.current.innerHTML.trim()) {
                      authorEditorRef.current.innerHTML = storyStudioContent;
                    }
                    setStoryStudioActiveTab("write");
                  }}
                  className="shadow-xs text-xs cursor-pointer"
                >
                  Write Story
                </Button>
                <Button
                  type="button"
                  variant={storyStudioActiveTab === "preview" ? "primary" : "secondary"}
                  size="sm"
                  icon={<Eye className="w-3.5 h-3.5" />}
                  iconPosition="left"
                  onClick={() => {
                    if (authorEditorRef.current) {
                      setStoryStudioContent(authorEditorRef.current.innerHTML);
                    }
                    setStoryStudioActiveTab("preview");
                  }}
                  className="shadow-xs text-xs cursor-pointer"
                >
                  Reader Preview
                </Button>
              </div>

              {/* Editorial Formatting Toolbar (Identical to /submit Page) */}
              {storyStudioActiveTab === "write" && (
                <div className="bg-white border border-gray-200 rounded-2xl p-2 flex flex-wrap items-center gap-1.5 shadow-xs sticky top-0 z-20">
                  {/* Text Style Group */}
                  <div className="flex items-center gap-1 pr-2 border-r border-gray-200">
                    <button
                      type="button"
                      title="Bold (Ctrl+B)"
                      onClick={() => executeAuthorCommand("bold")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.bold
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Italic (Ctrl+I)"
                      onClick={() => executeAuthorCommand("italic")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.italic
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Underline (Ctrl+U)"
                      onClick={() => executeAuthorCommand("underline")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.underline
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Underline className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Strikethrough"
                      onClick={() => executeAuthorCommand("strikeThrough")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.strikeThrough
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Strikethrough className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Headings Group */}
                  <div className="flex items-center gap-1 pr-2 border-r border-gray-200">
                    <button
                      type="button"
                      title="Section Heading (H2)"
                      onClick={() => executeAuthorCommand("formatBlock", activeFormats.h2 ? "<p>" : "<h2>")}
                      className={`px-2.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1 cursor-pointer ${
                        activeFormats.h2
                          ? "bg-[#E4F953] text-[#040706] shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Heading2 className="w-4 h-4" /> H2
                    </button>
                    <button
                      type="button"
                      title="Subheading (H3)"
                      onClick={() => executeAuthorCommand("formatBlock", activeFormats.h3 ? "<p>" : "<h3>")}
                      className={`px-2.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1 cursor-pointer ${
                        activeFormats.h3
                          ? "bg-[#E4F953] text-[#040706] shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Heading3 className="w-4 h-4" /> H3
                    </button>
                  </div>

                  {/* Lists Group */}
                  <div className="flex items-center gap-1 pr-2 border-r border-gray-200">
                    <button
                      type="button"
                      title="Bullet Points List"
                      onClick={() => executeAuthorCommand("insertUnorderedList")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.unorderedList
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Numbered Points List"
                      onClick={() => executeAuthorCommand("insertOrderedList")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.orderedList
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <ListOrdered className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Media, Hyperlink & Quotes Group */}
                  <div className="flex items-center gap-1 pr-2 border-r border-gray-200">
                    <button
                      type="button"
                      title="Insert Inline Image"
                      disabled={uploadingAuthorInlineImage}
                      onClick={() => authorInlineInputRef.current?.click()}
                      className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black transition-all cursor-pointer disabled:opacity-50"
                    >
                      {uploadingAuthorInlineImage ? <Loader2 className="w-4 h-4 animate-spin text-purple-600" /> : <ImageIcon className="w-4 h-4" />}
                    </button>
                    <input
                      ref={authorInlineInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        if (!e.target.files || !e.target.files[0]) return;
                        const file = e.target.files[0];
                        const formData = new FormData();
                        formData.append("file", file);
                        setUploadingAuthorInlineImage(true);
                        try {
                          const res = await apiFetch(`${API_BASE_URL}/uploads/image`, {
                            method: "POST",
                            body: formData,
                          });
                          if (res.ok) {
                            const json = await res.json();
                            if (authorEditorRef.current) {
                              authorEditorRef.current.focus();
                              const imgHtml = `<div contenteditable="false" class="my-6 text-center select-none"><img src="${json.url}" alt="Inline image" class="max-h-[420px] max-w-full w-auto mx-auto rounded-2xl border border-gray-200 shadow-md object-contain inline-block" /></div><p><br></p>`;
                              document.execCommand("insertHTML", false, imgHtml);
                              setStoryStudioContent(authorEditorRef.current.innerHTML);
                            }
                          } else {
                            alert("Failed to upload inline image");
                          }
                        } catch (err) {
                          console.error(err);
                          alert("Error uploading image");
                        } finally {
                          setUploadingAuthorInlineImage(false);
                          if (authorInlineInputRef.current) {
                            authorInlineInputRef.current.value = "";
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      title="Add / Edit Hyperlink"
                      onClick={handleAuthorOpenLinkModal}
                      className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black transition-all cursor-pointer"
                    >
                      <LinkIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Remove Hyperlink"
                      onClick={() => executeAuthorCommand("unlink")}
                      className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black transition-all cursor-pointer"
                    >
                      <Unlink className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Pull Quote Block"
                      onClick={() => executeAuthorCommand("formatBlock", activeFormats.blockquote ? "<p>" : "blockquote")}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        activeFormats.blockquote
                          ? "bg-[#E4F953] text-[#040706] font-bold shadow-xs border border-lime-400"
                          : "text-gray-600 hover:bg-gray-100 hover:text-black"
                      }`}
                    >
                      <Quote className="w-4 h-4" />
                    </button>
                  </div>

                  {/* History & Cleanup Group */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Undo"
                      onClick={() => executeAuthorCommand("undo")}
                      className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black cursor-pointer"
                    >
                      <Undo className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Redo"
                      onClick={() => executeAuthorCommand("redo")}
                      className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black cursor-pointer"
                    >
                      <Redo className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Remove Formatting"
                      onClick={() => executeAuthorCommand("removeFormat")}
                      className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-black cursor-pointer"
                    >
                      <RemoveFormatting className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Canvas or Reader Preview */}
              <div className={storyStudioActiveTab === "write" ? "block" : "hidden"}>
                <div
                  ref={authorEditorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() => {
                    if (authorEditorRef.current) {
                      setStoryStudioContent(authorEditorRef.current.innerHTML);
                    }
                    updateActiveFormats();
                  }}
                  onKeyUp={updateActiveFormats}
                  onMouseUp={updateActiveFormats}
                  onSelect={updateActiveFormats}
                  onKeyDown={handleAuthorEditorKeyDown}
                  onFocus={() => {
                    if (typeof window !== "undefined") {
                      document.execCommand("defaultParagraphSeparator", false, "p");
                    }
                    updateActiveFormats();
                  }}
                  className="w-full p-6 bg-white border border-gray-200 rounded-[24px] text-base text-gray-900 outline-none focus:border-black transition-all leading-relaxed min-h-[300px] shadow-xs font-poppins overflow-y-auto [&_p]:mb-4 [&_p]:mt-0 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_a]:text-emerald-700 [&_a]:underline [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-5 [&_h3]:mb-2 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-4 [&_blockquote]:py-2 [&_blockquote]:italic [&_blockquote]:my-4 [&_blockquote]:bg-gray-50/70"
                />
                <p className="text-[11px] text-gray-400 mt-1.5 px-2">
                  Pressing <kbd className="bg-gray-100 px-1 py-0.5 rounded text-gray-700 font-mono text-[10px]">Enter</kbd> starts a new paragraph.
                  Use <kbd className="bg-gray-100 px-1 py-0.5 rounded text-gray-700 font-mono text-[10px]">Shift+Enter</kbd> for a single line break.
                </p>
              </div>

              {storyStudioActiveTab === "preview" && (
                <div className="bg-gray-50 p-6 rounded-[24px] border border-gray-200 text-gray-900 leading-relaxed font-poppins animate-in fade-in">
                  <h2 className="text-2xl font-bold mb-2 text-gray-950">{storyStudioTitle || "Untitled"}</h2>
                  {storyStudioDescription.trim() && (
                    <p className="text-sm text-gray-600 italic leading-relaxed mb-4">{storyStudioDescription.trim()}</p>
                  )}
                  <div className="prose max-w-none text-base">
                    {renderStoryContent(convertHtmlToMarkdown(authorEditorRef.current ? authorEditorRef.current.innerHTML : storyStudioContent))}
                  </div>
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  setAuthorStoryStudioOpen(false);
                  setEditingCatalogStory(null);
                }}
                className="w-full sm:w-auto border border-gray-300 font-medium text-xs cursor-pointer"
              >
                Cancel
              </Button>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                {/* <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  icon={<Save className="w-4 h-4" />}
                  iconPosition="left"
                  disabled={savingAuthorStory || !storyStudioTitle.trim()}
                  onClick={() => handleAuthorStorySubmit(false)}
                  className="w-full sm:w-auto border border-gray-300 font-semibold text-xs cursor-pointer"
                >
                  {savingAuthorStory ? "Saving Draft..." : "Save Draft for Author"}
                </Button> */}
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  icon={<Sparkles className="w-4 h-4" />}
                  iconPosition="left"
                  disabled={savingAuthorStory || !storyStudioTitle.trim()}
                  onClick={() => handleAuthorStorySubmit(true)}
                  className="w-full sm:w-auto font-semibold text-xs cursor-pointer"
                >
                  {savingAuthorStory
                    ? (editingCatalogStory ? "Saving..." : "Publishing...")
                    : (editingCatalogStory ? "Save Changes" : "Publish Article Directly")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Authoring Studio Hyperlink Modal (Identical to /submit Page) */}
      {authorLinkModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-gray-200">
            <button
              onClick={() => setAuthorLinkModalOpen(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-black p-1 rounded-full hover:bg-gray-100 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Insert Hyperlink</h3>
                <p className="text-xs text-gray-500">Add an external link or reference URL</p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-gray-800 uppercase tracking-wider mb-1.5">
                  Link Text <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Read full study"
                  value={authorLinkText}
                  onChange={(e) => setAuthorLinkText(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 outline-none focus:border-black focus:bg-white transition-all font-medium shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-800 uppercase tracking-wider mb-1.5">
                  Target URL <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  placeholder="https://example.com"
                  value={authorLinkUrl}
                  onChange={(e) => setAuthorLinkUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAuthorApplyLink();
                  }}
                  autoFocus
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 outline-none focus:border-black focus:bg-white transition-all font-medium shadow-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setAuthorLinkModalOpen(false)}
                className="px-4 py-2 text-xs border border-gray-300 cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={handleAuthorApplyLink} className="px-5 py-2 text-xs cursor-pointer">
                Apply Hyperlink
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Author Painting / Video Submission Modal */}
      {addSubmissionModalOpen && addSubmissionAuthorTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in font-poppins">
          <div className={`relative w-full ${addSubmissionType === "PAINTING" ? "max-w-3xl" : "max-w-2xl"} bg-white rounded-[32px] p-5 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto flex flex-col space-y-5`}>
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold shadow-xs ${
                  addSubmissionType === "STORY"
                    ? "bg-gray-100 text-gray-800"
                    : addSubmissionType === "PAINTING"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-blue-100 text-blue-800"
                }`}>
                  {addSubmissionType === "STORY" ? <FileText className="w-5 h-5" /> : addSubmissionType === "PAINTING" ? <Palette className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg ${
                      addSubmissionType === "STORY"
                        ? "bg-gray-100 text-gray-800 border border-gray-200"
                        : addSubmissionType === "PAINTING"
                        ? "bg-purple-100 text-purple-800 border border-purple-200"
                        : "bg-blue-100 text-blue-800 border border-blue-200"
                    }`}>
                      {addSubmissionType === "STORY" ? "Article" : addSubmissionType === "PAINTING" ? "Visual Arts" : "Video Feature"}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-950 mt-0.5">
                    {editingCatalogStory
                      ? `Edit ${addSubmissionType === "PAINTING" ? "Visual Arts" : "Video"} — ${addSubmissionAuthorTarget.name || addSubmissionAuthorTarget.email}`
                      : `Start Writing for ${addSubmissionAuthorTarget.name || addSubmissionAuthorTarget.email}`}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {editingCatalogStory
                      ? "Update details, artwork, video link, or cover. The publication status and URL remain unchanged."
                      : "Choose a content type and submit on behalf of this author."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddSubmissionModalOpen(false);
                  setEditingCatalogStory(null);
                }}
                className="p-2 text-gray-400 hover:text-black rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Type Switcher (hidden while editing existing work) */}
            {!editingCatalogStory && (
            <div className="grid grid-cols-3 gap-2 p-1.5 bg-gray-100 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setAddSubmissionType("STORY");
                  setAddSubmissionError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  addSubmissionType === "STORY"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Article
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddSubmissionType("PAINTING");
                  setAddSubmissionCategory("Art");
                  setAddSubmissionError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  addSubmissionType === "PAINTING"
                    ? "bg-white text-purple-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Palette className="w-3.5 h-3.5" /> Visual Arts
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddSubmissionType("VIDEO");
                  setAddSubmissionCategory("Cinema");
                  setAddSubmissionError(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  addSubmissionType === "VIDEO"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Video className="w-3.5 h-3.5" /> Video
              </button>
            </div>
            )}

            {/* Error banner */}
            {addSubmissionError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-700 flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{addSubmissionError}</span>
              </div>
            )}

            {/* Form Fields */}
            <div className="space-y-4">
              {/* STORY: CTA to open Article Studio */}
              {addSubmissionType === "STORY" && (
                <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 p-8 flex flex-col items-center text-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gray-900 flex items-center justify-center text-2xl shadow-sm">
                    <PenLine className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Open Article Studio</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Writing an article uses the full rich-text editor. Click below to open the Article Studio for{" "}
                      <span className="font-semibold text-gray-800">{addSubmissionAuthorTarget?.name || addSubmissionAuthorTarget?.email}</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddSubmissionModalOpen(false);
                      setEditingCatalogStory(null);
                      setStoryAuthorTarget(addSubmissionAuthorTarget);
                      setStoryStudioTitle("");
                      setStoryStudioDescription("");
                      setStoryStudioContent("");
                      setStoryStudioCoverFile(null);
                      setStoryStudioCoverPreview(null);
                      setAuthorStoryStudioOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gray-900 hover:bg-gray-700 border border-gray-800 shadow-xs cursor-pointer transition-all"
                  >
                    <BookOpen className="w-4 h-4" />
                    Open Article Studio
                  </button>
                </div>
              )}

              {/* PAINTING / VIDEO: Title row */}
              {addSubmissionType !== "STORY" && (
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                    Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addSubmissionTitle}
                    onChange={(e) => setAddSubmissionTitle(e.target.value)}
                    placeholder={addSubmissionType === "PAINTING" ? "Title of painting, photograph, or artwork..." : "Title of video..."}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 outline-none focus:border-black focus:bg-white transition-all shadow-xs"
                  />
                </div>
              )}



              {/* Description (Required) - only for PAINTING / VIDEO */}
              {addSubmissionType !== "STORY" && (
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={addSubmissionDescription}
                  onChange={(e) => setAddSubmissionDescription(e.target.value)}
                  placeholder={
                    addSubmissionType === "PAINTING"
                      ? "Describe the visual arts piece, medium (oil, acrylic, photo, digital), camera, inspiration, dimensions..."
                      : "Describe what this video is about, creators, background..."
                  }
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none focus:border-black focus:bg-white transition-all shadow-xs resize-none"
                />
              </div>
              )}



              {/* PAINTING Type Specifics: Multi-Image Gallery & Optional Dedicated Cover */}
              {addSubmissionType === "PAINTING" && (
                <div className="space-y-4">
                  {/* 1. Gallery Artworks & Images */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-3 border-b border-gray-100">
                      <div className="min-w-0">
                        <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                          Visual Arts Artworks & Images <span className="text-rose-500">*</span>
                        </label>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Add one or multiple artworks. Image #1 is used as the default cover unless you upload a dedicated cover below.
                        </p>
                      </div>
                      {addSubmissionPaintingImages.length > 0 && (
                        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                          <span className="inline-flex items-center whitespace-nowrap text-[11px] font-bold px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-full">
                            {addSubmissionPaintingImages.length}&nbsp;{addSubmissionPaintingImages.length === 1 ? "Image" : "Images"}
                          </span>
                          <button
                            type="button"
                            onClick={() => addSubmissionPaintingGalleryRef.current?.click()}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-semibold text-gray-800 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5 text-purple-600" />
                            <span>Add More</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <input
                      ref={addSubmissionPaintingGalleryRef}
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleAddSubmissionPaintingImagesSelect}
                      className="hidden"
                    />

                    {addSubmissionPaintingImages.length === 0 ? (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => addSubmissionPaintingGalleryRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            addSubmissionPaintingGalleryRef.current?.click();
                          }
                        }}
                        className="relative border-2 border-dashed border-gray-200 hover:border-purple-300 transition-all rounded-2xl bg-purple-50/20 flex flex-col items-center justify-center text-center cursor-pointer py-10 px-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 mb-2.5 group-hover:scale-105 transition-transform">
                          <Palette className="w-6 h-6" />
                        </div>
                        <p className="text-xs font-bold text-gray-900">Upload Visual Artworks</p>
                        <p className="text-[11px] text-gray-500 max-w-xs mt-1 mb-2.5">
                          Select one or multiple paintings, photographs, or digital artworks.
                        </p>
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-semibold shadow-xs group-hover:bg-purple-700 transition-colors">
                          <Upload className="w-3.5 h-3.5" /> Choose Images (Multiple Allowed)
                        </span>
                        <p className="text-[10px] text-gray-400 mt-2.5">PNG, JPG, or WebP — up to 20MB each</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {addSubmissionPaintingImages.map((item, idx) => {
                          const isFirst = idx === 0;
                          return (
                            <div
                              key={item.id}
                              className={`group relative rounded-2xl border overflow-hidden bg-white flex flex-col transition-all ${
                                isFirst ? "border-purple-400 ring-2 ring-purple-100 shadow-sm" : "border-gray-200 hover:border-gray-300 shadow-xs"
                              }`}
                            >
                              <div className="relative aspect-[4/3] w-full bg-gray-900 overflow-hidden">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={item.previewUrl}
                                  alt={item.name || `Artwork #${idx + 1}`}
                                  className="w-full h-full object-cover object-center"
                                />
                                <div className="absolute top-2 left-2 z-10">
                                  <span
                                    className={`text-[9px] font-bold px-2 py-0.5 rounded-md shadow-xs ${
                                      isFirst
                                        ? "bg-purple-600 text-white inline-flex items-center gap-1"
                                        : "bg-black/70 backdrop-blur-xs text-white"
                                    }`}
                                  >
                                    {isFirst ? (
                                      <>
                                        <Star className="w-2.5 h-2.5 fill-current" />
                                        #1 Cover (Default)
                                      </>
                                    ) : (
                                      `#${idx + 1}`
                                    )}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleAddSubmissionRemovePaintingImage(item.id)}
                                  aria-label={`Remove artwork image #${idx + 1}`}
                                  className="absolute top-2 right-2 z-10 p-1.5 bg-black/60 hover:bg-rose-600 text-white rounded-lg shadow-md backdrop-blur-xs transition-all cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="p-2.5 bg-white flex-1 flex flex-col justify-between gap-2">
                                <div>
                                  <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                                    <Edit3 className="w-2.5 h-2.5 text-purple-600" />
                                    Artwork Name
                                  </label>
                                  <input
                                    type="text"
                                    value={item.name}
                                    onChange={(e) => handleAddSubmissionPaintingNameChange(item.id, e.target.value)}
                                    placeholder={`Artwork #${idx + 1}`}
                                    className="w-full text-[11px] font-semibold text-gray-900 bg-gray-50 focus:bg-white border border-gray-200 focus:border-purple-500 rounded-lg px-2 py-1 outline-none transition-all placeholder:text-gray-400 placeholder:font-normal"
                                  />
                                </div>
                                <div className="pt-1.5 border-t border-gray-100 flex items-center justify-between">
                                  {isFirst ? (
                                    <span className="text-[10px] font-bold text-purple-700 inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-purple-600" /> Default Cover
                                    </span>
                                  ) : (
                                    <>
                                      <span className="text-[10px] text-gray-400">Slide #{idx + 1}</span>
                                      <button
                                        type="button"
                                        onClick={() => handleAddSubmissionMakePaintingCover(idx)}
                                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-[10px] font-bold transition-all cursor-pointer"
                                      >
                                        <Star className="w-2.5 h-2.5 text-purple-600" />
                                        Set as Cover
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => addSubmissionPaintingGalleryRef.current?.click()}
                          className="border-2 border-dashed border-gray-200 hover:border-purple-300 rounded-2xl min-h-[180px] flex flex-col items-center justify-center text-center cursor-pointer p-4 bg-gray-50/50 hover:bg-purple-50/30 transition-all group"
                        >
                          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                            <Plus className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-bold text-gray-700 group-hover:text-purple-700">Add More Images</span>
                          <span className="text-[10px] text-gray-400 mt-0.5">Select files</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. Optional Dedicated Cover Image */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                          Dedicated Cover Image
                        </label>
                        <span className="text-[10px] font-medium text-gray-500 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-md">
                          Optional
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
                        Ratio 3:4 Portrait · 900 × 1200 px
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-500 mb-3">
                      Leave empty to automatically use <strong className="text-gray-700">Image #1</strong> from the gallery above as the card cover.
                    </p>

                    <input
                      ref={addSubmissionPaintingCoverRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAddSubmissionPaintingCoverSelect}
                      className="hidden"
                    />

                    {(() => {
                      const cardPreviewSrc = addSubmissionPaintingCoverPreview || addSubmissionPaintingImages[0]?.previewUrl || null;
                      return (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            {addSubmissionPaintingCoverPreview ? (
                              <div className="p-3.5 rounded-2xl border border-purple-200 bg-purple-50/30 flex items-center gap-3.5">
                                <div className="w-16 h-20 rounded-xl overflow-hidden border border-purple-200 bg-gray-100 shrink-0">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={addSubmissionPaintingCoverPreview}
                                    alt="Custom Cover Preview"
                                    className="w-full h-full object-cover object-top"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md mb-1">
                                    <CheckCircle2 className="w-3 h-3" /> Custom Cover Active
                                  </span>
                                  <p className="text-[11px] text-gray-600">
                                    Overrides Image #1 on cards and homepage feeds.
                                  </p>
                                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => addSubmissionPaintingCoverRef.current?.click()}
                                      className="px-3 py-1 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-semibold text-gray-800 cursor-pointer"
                                    >
                                      Change
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAddSubmissionPaintingCoverPreview((prev) => {
                                          if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
                                          return null;
                                        });
                                        setAddSubmissionPaintingCoverFile(null);
                                        setAddSubmissionPaintingCoverRawUrl(null);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" /> Remove
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addSubmissionPaintingCoverRef.current?.click()}
                                className="w-full border-2 border-dashed border-gray-200 hover:border-gray-400 rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-50/70 transition-all text-left"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-9 h-9 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0">
                                    <ImageIcon className="w-4 h-4 text-gray-500" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-gray-800">Upload custom cover image (optional)</p>
                                    <p className="text-[11px] text-gray-400 truncate">
                                      {addSubmissionPaintingImages[0]?.name
                                        ? `Currently using: ${addSubmissionPaintingImages[0].name}`
                                        : "Defaults to gallery Image #1"}
                                    </p>
                                  </div>
                                </div>
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-300 bg-white text-[11px] font-semibold text-gray-800 shrink-0">
                                  <Upload className="w-3 h-3" /> Select
                                </span>
                              </button>
                            )}
                          </div>

                          {cardPreviewSrc && (
                            <div className="flex flex-col items-center shrink-0">
                              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                                {addSubmissionPaintingCoverPreview ? "Card Preview (3:4)" : "Card Preview (#1)"}
                              </span>
                              <div className="w-[120px] bg-white border border-gray-200 rounded-[16px] p-2 shadow-xs text-left">
                                <div className="relative w-full aspect-[3/4] rounded-[10px] overflow-hidden bg-gray-100 mb-1.5">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={cardPreviewSrc}
                                    alt="Website card preview"
                                    className="w-full h-full object-cover object-top"
                                  />
                                  <span className="absolute top-1.5 left-1.5 bg-[#E4F953] text-[#040706] font-bold text-[7px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm shadow-xs">
                                    VISUAL ARTS
                                  </span>
                                </div>
                                <p className="text-[10px] font-bold text-gray-950 line-clamp-1">
                                  {addSubmissionTitle.trim() || "Artwork title"}
                                </p>
                                <p className="text-[9px] text-gray-600 truncate">
                                  By {addSubmissionAuthorTarget.name || addSubmissionAuthorTarget.email}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* VIDEO Type Specifics */}
              {addSubmissionType === "VIDEO" && (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                        YouTube Video URL <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] font-medium text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gray-400" /> Max duration: 30 minutes
                      </span>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        type="url"
                        required
                        value={addSubmissionVideoUrl}
                        onChange={(e) => setAddSubmissionVideoUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                        className={`w-full px-4 py-2.5 pr-10 bg-gray-50 border rounded-xl text-xs font-semibold text-gray-900 outline-none transition-all shadow-xs ${
                          addSubmissionVideoDurationError
                            ? "border-rose-300 focus:border-rose-500 focus:bg-white"
                            : addSubmissionVideoUrl && !checkingAddSubmissionVideoDuration
                            ? "border-emerald-300 focus:border-emerald-500 focus:bg-white"
                            : "border-gray-200 focus:border-black focus:bg-white"
                        }`}
                      />
                      {checkingAddSubmissionVideoDuration && (
                        <div className="absolute right-3 flex items-center">
                          <Loader2 className="w-3.5 h-3.5 text-gray-400 animate-spin" />
                        </div>
                      )}
                      {!checkingAddSubmissionVideoDuration && addSubmissionVideoUrl && !addSubmissionVideoDurationError && (
                        <div className="absolute right-3 flex items-center">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      Only YouTube videos under 30 minutes are accepted (supports standard <code className="bg-gray-100 px-1 rounded text-[10px]">youtube.com/watch</code>, <code className="bg-gray-100 px-1 rounded text-[10px]">youtu.be</code>, and <code className="bg-gray-100 px-1 rounded text-[10px]">Shorts</code>).
                    </p>
                  </div>

                  {/* Duration Status / Error Alerts */}
                  {checkingAddSubmissionVideoDuration && (
                    <div className="flex items-center gap-2 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-[11px] font-medium">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-blue-600" />
                      <span>Verifying YouTube video and checking duration (must be under 30 mins)...</span>
                    </div>
                  )}

                  {!checkingAddSubmissionVideoDuration && addSubmissionVideoDurationError && (
                    <div className="flex items-start gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                      <div>
                        <p className="font-semibold text-rose-900 text-xs">Video Not Eligible</p>
                        <p className="text-[11px] text-rose-700">{addSubmissionVideoDurationError}</p>
                      </div>
                    </div>
                  )}

                  {!checkingAddSubmissionVideoDuration && !addSubmissionVideoDurationError && addSubmissionVideoUrl && (
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px] font-medium">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                        <span>YouTube video verified (under 30 minutes limit).</span>
                      </div>
                      {addSubmissionVideoDuration && (
                        <span className="inline-flex items-center gap-1 font-semibold bg-emerald-100/80 text-emerald-800 px-2 py-0.5 rounded-md">
                          <Clock className="w-3 h-3 text-emerald-600" /> {addSubmissionVideoDuration}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Video Live Preview */}
                  {addSubmissionVideoUrl && !addSubmissionVideoDurationError && (() => {
                    const embed = getAddSubmissionVideoEmbed(addSubmissionVideoUrl);
                    if (!embed || embed.type !== "youtube") return null;
                    return (
                      <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-black aspect-video max-h-56 flex items-center justify-center">
                        <iframe
                          src={embed.embedUrl}
                          title="Video preview"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                    );
                  })()}

                  {/* Optional Video Thumbnail */}
                  <div>
                    <label className="block text-xs font-bold text-gray-900 mb-1.5 uppercase tracking-wider">
                      Custom Thumbnail Cover <span className="text-gray-400 font-normal lowercase">(optional)</span>
                    </label>
                    <input
                      type="file"
                      ref={addSubmissionPaintingRef}
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          setAddSubmissionPaintingFile(file);
                          setAddSubmissionPaintingPreview(URL.createObjectURL(file));
                        }
                      }}
                    />
                    <div
                      onClick={() => addSubmissionPaintingRef.current?.click()}
                      className="relative border-2 border-dashed border-gray-200 hover:border-gray-400 rounded-2xl p-3 bg-gray-50/50 flex flex-col items-center justify-center text-center cursor-pointer min-h-[100px] transition-all group"
                    >
                      {addSubmissionPaintingPreview ? (
                        <div className="relative inline-flex items-center justify-center max-w-full rounded-xl overflow-hidden shadow-xs border border-gray-200 bg-gray-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={addSubmissionPaintingPreview}
                            alt="Cover Preview"
                            className="block max-w-full max-h-[180px] w-auto h-auto object-contain"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAddSubmissionPaintingFile(null);
                              setAddSubmissionPaintingPreview(null);
                            }}
                            className="absolute top-2 right-2 z-10 text-[10px] py-0.5 px-2 rounded-lg shadow-md bg-white text-rose-600 font-semibold cursor-pointer border border-gray-200"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 py-2">
                          <ImageIcon className="w-4 h-4 text-gray-400" />
                          <p className="text-xs font-semibold text-gray-600">Upload custom thumbnail image (optional)</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAddSubmissionModalOpen(false);
                  setEditingCatalogStory(null);
                }}
                className="w-full sm:w-auto border border-gray-300 font-medium text-xs cursor-pointer"
              >
                Cancel
              </Button>

              {addSubmissionType !== "STORY" && (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {!editingCatalogStory && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={savingAddSubmission || !addSubmissionTitle.trim() || !addSubmissionDescription.trim()}
                    onClick={() => handleAuthorSubmissionSubmit(false)}
                    className="w-full sm:w-auto border border-gray-300 font-semibold text-xs cursor-pointer"
                  >
                    {savingAddSubmission ? "Saving..." : "Save as Draft"}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                  iconPosition="left"
                  disabled={savingAddSubmission || !addSubmissionTitle.trim() || !addSubmissionDescription.trim()}
                  onClick={() => handleAuthorSubmissionSubmit(true)}
                  className="w-full sm:w-auto font-semibold text-xs cursor-pointer"
                >
                  {savingAddSubmission
                    ? (editingCatalogStory ? "Saving..." : "Publishing...")
                    : editingCatalogStory
                    ? "Save Changes"
                    : `Publish ${addSubmissionType === "PAINTING" ? "Visual Arts" : "Video"} Directly`}
                </Button>
              </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Unpublish Reason Modal */}
      {unpublishTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in font-poppins"
          onClick={() => !unpublishSaving && setUnpublishTarget(null)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-[28px] shadow-2xl p-6 sm:p-8 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                <Archive className="w-5 h-5 text-amber-700" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold text-gray-950 leading-tight">Unpublish Content</h2>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                  This will hide{" "}
                  <span className="font-semibold text-gray-800 truncate">"{unpublishTarget.title}"</span>{" "}
                  from the public catalog. The author will be notified with your reason.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !unpublishSaving && setUnpublishTarget(null)}
                className="p-1.5 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 cursor-pointer transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Reason presets */}
            <div>
              <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                Reason for unpublishing <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {[
                  "Content violates guidelines",
                  "Requires revision",
                  "Duplicate submission",
                  "Author requested removal",
                  "Copyright issue",
                  "Low quality content",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setUnpublishReason(preset)}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer transition-all ${
                      unpublishReason === preset
                        ? "bg-gray-900 text-white border-gray-900"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-400 hover:text-gray-900"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={unpublishReason}
                onChange={(e) => setUnpublishReason(e.target.value)}
                placeholder="Describe the reason in detail (required)..."
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium text-gray-900 outline-none focus:border-gray-800 focus:bg-white transition-all resize-none shadow-xs"
                maxLength={500}
              />
            </div>

            {/* Error */}
            {unpublishError && (
              <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-700">
                <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                {unpublishError}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setUnpublishTarget(null)}
                disabled={unpublishSaving}
                className="flex-1 border border-gray-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </Button>
              <button
                type="button"
                disabled={unpublishSaving || !unpublishReason.trim()}
                onClick={handleConfirmUnpublish}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed border border-amber-700 shadow-xs cursor-pointer transition-all"
              >
                {unpublishSaving ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Unpublishing...</>
                ) : (
                  <><Archive className="w-3.5 h-3.5" /> Confirm Unpublish</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Place Work Under Dispute Action Modal ─────────────────────────────── */}
      {disputeModalReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in font-poppins"
          onClick={() => !disputeActionSaving && setDisputeModalReport(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-950 leading-snug">
                    Place Work Under Dispute
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5 font-medium line-clamp-1">
                    "{disputeModalReport.storyTitle || "Reported Work"}"
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={disputeActionSaving}
                onClick={() => setDisputeModalReport(null)}
                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Explanatory Banner */}
            <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 text-xs text-amber-950 space-y-2">
              <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                What happens when a work is marked as Disputed:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-amber-900/90 text-[11px] leading-relaxed">
                <li>The work is <strong>immediately hidden</strong> from the public catalog & search.</li>
                <li>The author receives an in-app notification with a <strong>30-day window</strong> to submit their explanation/proof.</li>
                <li>If the author does not respond within 30 days, the work will be <strong>automatically unpublished</strong>.</li>
              </ul>
            </div>

            {/* Report Reason Context */}
            {disputeModalReport.reason && (
              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 text-xs space-y-1">
                <div className="flex items-center justify-between text-gray-500 text-[10px] uppercase tracking-wider font-semibold">
                  <span>Report Reason</span>
                  <span>Reported by {disputeModalReport.reporterName || disputeModalReport.reporterEmail}</span>
                </div>
                <p className="font-bold text-gray-900">{disputeModalReport.reason.replace(/_/g, " ")}</p>
                {disputeModalReport.details && (
                  <p className="text-gray-600 text-xs italic">"{disputeModalReport.details}"</p>
                )}
              </div>
            )}

            {/* Dispute Reason / Editorial Note Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Dispute Reason / Editorial Note for Author <span className="text-gray-400 font-normal normal-case">(Visible to author)</span>
              </label>
              <textarea
                rows={4}
                value={disputeEditorialReason}
                onChange={(e) => setDisputeEditorialReason(e.target.value)}
                placeholder="State the reason for dispute (e.g. Ownership claim filed, plagiarism review required) and specify what proof or clarification the author needs to submit..."
                className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-amber-500 focus:bg-white resize-y font-normal transition-all"
              />
            </div>

            {/* Error Message */}
            {disputeActionError && (
              <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-700">
                <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                {disputeActionError}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={disputeActionSaving}
                onClick={() => setDisputeModalReport(null)}
                className="h-9 px-4 rounded-full text-xs font-semibold border border-gray-300 text-gray-700 hover:bg-gray-100 cursor-pointer shadow-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={disputeActionSaving}
                onClick={handleConfirmDisputeAction}
                className="h-9 px-5 bg-amber-600 hover:bg-amber-700 text-white rounded-full text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                icon={<AlertTriangle className="w-3.5 h-3.5" />}
                iconPosition="left"
              >
                {disputeActionSaving ? "Placing Under Dispute..." : "Confirm & Hide Work"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Community Members Modal */}
      {membersModalComm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setMembersModalComm(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-gray-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0"
                  style={{ backgroundColor: membersModalComm.color || "#29ABE1" }}
                >
                  {membersModalComm.name?.[0] || "C"}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-gray-900 truncate">
                    {membersModalComm.name} — Members
                  </h3>
                  <p className="text-[11px] text-gray-500 font-mono truncate">
                    /communities/{membersModalComm.slug} · {commMembersMeta.total} total member{commMembersMeta.total === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={commMembersExporting || commMembersMeta.total === 0}
                  onClick={handleExportCommunityMembers}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-[11px] font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Export members CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  {commMembersExporting ? "Exporting..." : "Export CSV"}
                </button>
                <button
                  type="button"
                  onClick={() => setMembersModalComm(null)}
                  className="p-2 text-gray-400 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0"
                  aria-label="Close members modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchCommunityMembers(membersModalComm.slug, 1, commMembersSearch);
              }}
              className="px-6 py-3 border-b border-gray-100 flex items-center gap-2 shrink-0 bg-gray-50/70"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={commMembersSearch}
                  onChange={(e) => setCommMembersSearch(e.target.value)}
                  placeholder="Search members by name or email..."
                  className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-8 py-2 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black"
                />
                {commMembersSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setCommMembersSearch("");
                      fetchCommunityMembers(membersModalComm.slug, 1, "");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              >
                Search
              </Button>
            </form>

            {/* Members List */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {commMembersLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-500">
                  <Loader2 className="w-6 h-6 animate-spin text-black" />
                  <p className="text-xs font-medium">Loading members...</p>
                </div>
              ) : commMembersError ? (
                <div className="py-10 text-center text-xs font-semibold text-rose-600">
                  {commMembersError}
                </div>
              ) : commMembers.length === 0 ? (
                <div className="py-12 text-center">
                  <Users className="w-9 h-9 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm font-semibold text-gray-700">No members found</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {commMembersSearch.trim()
                      ? "Try a different name or email."
                      : "Nobody has joined this community yet."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {commMembers.map((member) => (
                    <div
                      key={member.id || member.userId}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {member.avatarUrl ? (
                          <img
                            src={formatAssetUrl(member.avatarUrl)}
                            alt={member.name || member.email}
                            className="w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-gray-100 text-gray-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {(member.name || member.email || "?")[0].toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-gray-900 truncate">
                              {member.name || "No name set"}
                            </span>
                            {member.userRole && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                                {member.userRole}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 truncate">{member.email}</p>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                        <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap text-right">
                          Joined{" "}
                          {new Date(member.joinedAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </span>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={commMemberActionId === member.userId}
                            onClick={() => handleRemoveCommunityMember(member)}
                            className="px-2 py-1 rounded-lg text-[10px] font-bold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pagination Footer */}
            {commMembersMeta.totalPages > 1 && (
              <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between text-xs bg-gray-50/70 shrink-0">
                <span className="text-gray-500 font-medium">
                  Page {commMembersMeta.page} of {commMembersMeta.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={commMembersMeta.page <= 1 || commMembersLoading}
                    onClick={() => fetchCommunityMembers(membersModalComm.slug, commMembersMeta.page - 1, commMembersSearch)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={commMembersMeta.page >= commMembersMeta.totalPages || commMembersLoading}
                    onClick={() => fetchCommunityMembers(membersModalComm.slug, commMembersMeta.page + 1, commMembersSearch)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Community Posts Moderation Modal */}
      {postsModalComm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPostsModalComm(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-gray-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-gray-900 truncate">
                  {postsModalComm.name} — Posts
                </h3>
                <p className="text-[11px] text-gray-500 font-mono truncate">
                  /communities/{postsModalComm.slug} · {commPostsMeta.total} post{commPostsMeta.total === 1 ? "" : "s"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPostsModalComm(null)}
                className="p-2 text-gray-400 hover:text-gray-800 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0"
                aria-label="Close posts modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filters & Search */}
            <div className="px-6 py-3 border-b border-gray-100 bg-gray-50/70 flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5 shrink-0">
                {(["ALL", "ACTIVE", "REMOVED"] as const).map((statusKey) => (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => {
                      setCommPostsStatus(statusKey);
                      fetchCommunityPosts(postsModalComm.slug, 1, statusKey, commPostsSearch);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                      commPostsStatus === statusKey
                        ? "bg-black text-white"
                        : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {statusKey === "ALL" ? "All" : statusKey === "ACTIVE" ? "Active" : "Removed"}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchCommunityPosts(postsModalComm.slug, 1, commPostsStatus, commPostsSearch);
                }}
                className="flex items-center gap-2 flex-1"
              >
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={commPostsSearch}
                    onChange={(e) => setCommPostsSearch(e.target.value)}
                    placeholder="Search posts by title or author..."
                    className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black"
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" className="h-8 px-3.5 rounded-xl text-xs font-semibold cursor-pointer">
                  Search
                </Button>
              </form>
            </div>

            {/* Posts List */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {commPostsLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-500">
                  <Loader2 className="w-6 h-6 animate-spin text-black" />
                  <p className="text-xs font-medium">Loading posts...</p>
                </div>
              ) : commPosts.length === 0 ? (
                <div className="py-12 text-center">
                  <MessageSquare className="w-9 h-9 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm font-semibold text-gray-700">No posts found</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {commPosts.map((post) => (
                    <div key={post.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {post.isPinned && (
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              Pinned
                            </span>
                          )}
                          {post.isLocked && (
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-gray-200 text-gray-700">
                              Locked
                            </span>
                          )}
                          {post.status === "REMOVED" && (
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                              Removed
                            </span>
                          )}
                          {post.flair && (
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                              {post.flair}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-gray-900 break-words">{post.title}</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          By {post.authorName || post.authorEmail} ·{" "}
                          {new Date(post.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          })}{" "}
                          · {post.upvotes ?? 0} votes · {post.commentCount ?? 0} comments
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <Link
                          href={`/communities/${postsModalComm.slug}/posts/${post.id}`}
                          target="_blank"
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                        >
                          Open
                        </Link>
                        {post.status !== "REMOVED" && (
                          <>
                            <button
                              type="button"
                              disabled={commPostActionId === post.id}
                              onClick={() => handleCommunityPostModeration(post, "pin")}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer disabled:opacity-50"
                            >
                              {post.isPinned ? "Unpin" : "Pin"}
                            </button>
                            <button
                              type="button"
                              disabled={commPostActionId === post.id}
                              onClick={() => handleCommunityPostModeration(post, "lock")}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-gray-200 bg-gray-100 text-gray-800 hover:bg-gray-200 cursor-pointer disabled:opacity-50"
                            >
                              {post.isLocked ? "Unlock" : "Lock"}
                            </button>
                            <button
                              type="button"
                              disabled={commPostActionId === post.id}
                              onClick={() => handleCommunityPostModeration(post, "remove")}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pagination Footer */}
            {commPostsMeta.totalPages > 1 && (
              <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between text-xs bg-gray-50/70 shrink-0">
                <span className="text-gray-500 font-medium">
                  Page {commPostsMeta.page} of {commPostsMeta.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={commPostsMeta.page <= 1 || commPostsLoading}
                    onClick={() => fetchCommunityPosts(postsModalComm.slug, commPostsMeta.page - 1, commPostsStatus, commPostsSearch)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={commPostsMeta.page >= commPostsMeta.totalPages || commPostsLoading}
                    onClick={() => fetchCommunityPosts(postsModalComm.slug, commPostsMeta.page + 1, commPostsStatus, commPostsSearch)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Expanded Image Lightbox Modal for Submissions & Artworks */}
      <ImageLightboxModal
        isOpen={lightboxState.isOpen}
        onClose={() => setLightboxState((prev) => ({ ...prev, isOpen: false }))}
        images={lightboxState.images}
        initialIndex={lightboxState.initialIndex}
        title={lightboxState.title}
        subtitle={lightboxState.subtitle}
        badgeLabel={lightboxState.badgeLabel}
      />
    </div>
  );
}

export default function EditorialDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center font-poppins">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-black mb-4"></div>
            <p className="text-gray-900 text-sm font-semibold tracking-wider">Loading Editorial Workspace...</p>
          </div>
        </div>
      }
    >
      <EditorialDashboardContent />
    </Suspense>
  );
}
