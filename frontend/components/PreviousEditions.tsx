"use client";

import React, { useState, useEffect } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Loader2, Lock } from "lucide-react";
import dynamic from "next/dynamic";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import type { Swiper as SwiperClass } from "swiper";

import "swiper/css";
import "swiper/css/navigation";

const EditionFlipbook = dynamic(() => import("./EditionFlipbook"), { ssr: false });
const SubscriptionGateModal = dynamic(() => import("./SubscriptionGateModal"), { ssr: false });

import { API_BASE_URL, apiFetch, formatAssetUrl } from "@/lib/config";

export interface EditionItem {
  id: string;
  title: string;
  pdfUrl?: string | null;
  coverImage?: string | null;
  isPublished?: boolean;
  sortOrder?: number;
  createdAt?: string;
  hasAccess?: boolean;
}

export interface PreviousEditionsProps {
  title?: string;
  isSubscribed?: boolean;
  initialEditions?: EditionItem[];
  initialHasMore?: boolean;
}

export const PreviousEditions: React.FC<PreviousEditionsProps> = ({
  title = "Previous Editions",
  isSubscribed = false,
  initialEditions,
  initialHasMore,
}) => {
  const [editions, setEditions] = useState<EditionItem[]>(initialEditions || []);
  const [loading, setLoading] = useState(!initialEditions || initialEditions.length === 0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore !== undefined ? initialHasMore : true);
  const [swiperInstance, setSwiperInstance] = useState<SwiperClass | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);
  const [openEdition, setOpenEdition] = useState<EditionItem | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [gateOpen, setGateOpen] = useState(false);
  const [pendingEdition, setPendingEdition] = useState<EditionItem | null>(null);

  const isFirstMountRef = React.useRef(true);
  const pageRef = React.useRef(1);
  const hasMoreRef = React.useRef(initialHasMore !== undefined ? initialHasMore : true);
  const loadingMoreRef = React.useRef(false);
  const editionsLengthRef = React.useRef((initialEditions || []).length);
  const pendingSlideNextRef = React.useRef(false);

  const syncNavState = (swiper: SwiperClass | null) => {
    if (!swiper) return;
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    editionsLengthRef.current = editions.length;
    if (!swiperInstance) return;
    swiperInstance.update();
    if (pendingSlideNextRef.current) {
      pendingSlideNextRef.current = false;
      swiperInstance.slideNext();
    }
    const rafId = requestAnimationFrame(() => {
      syncNavState(swiperInstance);
    });
    return () => cancelAnimationFrame(rafId);
  }, [editions.length, swiperInstance]);

  const fetchEditionsPage = async (pageNum: number) => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/editions?page=${pageNum}&limit=10`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();

      let items: EditionItem[] = [];
      let nextHasMore = false;

      if (json && json.data && Array.isArray(json.data)) {
        items = json.data;
        nextHasMore = json.meta?.hasMore ?? (json.meta?.page < json.meta?.totalPages);
      } else if (Array.isArray(json)) {
        items = json;
        nextHasMore = false;
      }

      return { items, hasMore: nextHasMore, ok: true };
    } catch (err) {
      console.error("[PreviousEditions] fetch page failed:", err);
      return { items: [], hasMore: false, ok: false };
    }
  };

  const fetchInitial = async () => {
    setLoading(true);
    pageRef.current = 1;
    setPage(1);
    const { items, hasMore: more, ok } = await fetchEditionsPage(1);
    if (items.length > 0) {
      setEditions(items);
      hasMoreRef.current = more;
      setHasMore(more);
    } else if (ok) {
      setEditions([]);
      hasMoreRef.current = false;
      setHasMore(false);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      if (initialEditions && initialEditions.length > 0 && !isSubscribed) {
        return;
      }
    }
    fetchInitial();
  }, [isSubscribed]);

  const loadNextPage = async (): Promise<number> => {
    if (loadingMoreRef.current || !hasMoreRef.current) return 0;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = pageRef.current + 1;
      const { items, hasMore: more, ok } = await fetchEditionsPage(nextPage);

      if (!ok) {
        return 0;
      }

      if (items.length > 0) {
        pageRef.current = nextPage;
        setPage(nextPage);
        hasMoreRef.current = more;
        setHasMore(more);
        setEditions((prev) => {
          const existing = new Set(prev.map((e) => e.id));
          const newUnique = items.filter((item) => !existing.has(item.id));
          return [...prev, ...newUnique];
        });
        return items.length;
      }

      hasMoreRef.current = false;
      setHasMore(false);
      return 0;
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  };

  const shouldLoadMore = (swiper: SwiperClass) => {
    if (!hasMoreRef.current || loadingMoreRef.current) return false;
    const spv = swiper.params.slidesPerView;
    const visible = typeof spv === "number" ? Math.ceil(spv) : 1;
    return swiper.isEnd || swiper.activeIndex + visible >= editionsLengthRef.current - 2;
  };

  const handleNextSlide = async () => {
    if (!swiperInstance || loadingMoreRef.current) return;

    const wasAtEnd = swiperInstance.isEnd;
    if (wasAtEnd && hasMoreRef.current) {
      pendingSlideNextRef.current = true;
      const added = await loadNextPage();
      if (added === 0) {
        pendingSlideNextRef.current = false;
      }
      return;
    }

    swiperInstance.slideNext();
    if (shouldLoadMore(swiperInstance)) {
      void loadNextPage();
    }
  };

  const handleImgError = (id: string) => {
    setImgErrors((prev) => ({ ...prev, [id]: true }));
  };

  const displayList = editions;

  return (
    <>
      <section id="previous-editions" className="relative w-full bg-white py-12 lg:py-16 font-poppins overflow-hidden">
        <div className="container px-4 sm:px-6 lg:px-8 mx-auto relative z-10">
          {/* Section Header */}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium text-dark-text tracking-tight mb-8 sm:mb-10 lg:mb-12 text-left">
            {title}
          </h2>

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col">
                  <div className="w-full aspect-[3/4] rounded-2xl bg-gray-100 animate-pulse" />
                  <div className="mt-3.5 h-5 bg-gray-100 rounded-lg animate-pulse w-2/3" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Swiper Carousel */}
              <Swiper
                onSwiper={(swiper) => {
                  setSwiperInstance(swiper);
                  syncNavState(swiper);
                }}
                modules={[Navigation]}
                spaceBetween={24}
                slidesPerView={1.15}
                onSlideChange={(swiper) => {
                  syncNavState(swiper);
                  if (shouldLoadMore(swiper)) {
                    void loadNextPage();
                  }
                }}
                onReachEnd={(swiper) => {
                  syncNavState(swiper);
                  if (hasMoreRef.current && !loadingMoreRef.current) {
                    void loadNextPage();
                  }
                }}
                onResize={(swiper) => {
                  syncNavState(swiper);
                }}
                breakpoints={{
                  480: { slidesPerView: 1.8, spaceBetween: 20 },
                  640: { slidesPerView: 2.3, spaceBetween: 24 },
                  768: { slidesPerView: 3, spaceBetween: 24 },
                  1024: { slidesPerView: 4, spaceBetween: 24 },
                }}
                className="w-full !pb-2"
              >
                {displayList.map((edition) => {
                  const showCover = !!(edition.coverImage && !imgErrors[edition.id]);
                  return (
                    <SwiperSlide key={edition.id} className="!h-auto">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!isSubscribed) {
                            setPendingEdition(edition);
                            setGateOpen(true);
                          } else if (edition.pdfUrl) {
                            setOpenEdition(edition);
                          } else {
                            try {
                              const res = await apiFetch(`${API_BASE_URL}/editions/${edition.id}`);
                              if (res.ok) {
                                const fullEdition = await res.json();
                                if (fullEdition.pdfUrl) {
                                  setOpenEdition(fullEdition);
                                  return;
                                }
                              }
                            } catch (e) {
                              console.error(e);
                            }
                            setPendingEdition(edition);
                            setGateOpen(true);
                          }
                        }}
                        className="flex flex-col group cursor-pointer text-left w-full h-full"
                      >
                        {/* Cover Image Container */}
                        <div className="relative w-full aspect-[3/4] rounded-[18px] sm:rounded-[22px] overflow-hidden bg-gray-100 shadow-xs group-hover:shadow-lg transition-all duration-300">
                          {showCover ? (
                            <img
                              src={formatAssetUrl(edition.coverImage!)}
                              alt={edition.title}
                              onError={() => handleImgError(edition.id)}
                              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-amber-100 to-amber-200">
                              <BookOpen className="w-12 h-12 text-amber-800/40" />
                              <span className="text-xs text-amber-900 font-semibold text-center px-4 leading-snug">
                                {edition.title}
                              </span>
                            </div>
                          )}
                          {/* Lock overlay for non-subscribers */}
                          {!isSubscribed && (
                            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 rounded-[18px] sm:rounded-[22px] z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-gray-900" />
                              </div>
                              <span className="text-white text-xs font-semibold px-3 py-1 bg-black/60 rounded-full">
                                Subscribe to Read
                              </span>
                            </div>
                          )}

                        </div>

                        {/* Edition Title */}
                        <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-dark-text tracking-tight mt-4 group-hover:text-black transition-colors line-clamp-1">
                          {edition.title}
                        </h3>
                      </button>
                    </SwiperSlide>
                  );
                })}
              </Swiper>

              {/* Navigation Controls on Bottom Right */}
              <div className="flex items-center justify-end gap-3 mt-6 sm:mt-8">
                <button
                  type="button"
                  onClick={() => swiperInstance?.slidePrev()}
                  disabled={isBeginning}
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:text-black hover:border-gray-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Previous edition"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[1.75]" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  disabled={loadingMore || (isEnd && !hasMore)}
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:text-black hover:border-gray-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Next edition"
                >
                  {loadingMore ? (
                    <Loader2 className="w-4 h-4 animate-spin text-gray-600" />
                  ) : (
                    <ChevronRight className="w-5 h-5 stroke-[1.75]" />
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Flipbook Modal — only for subscribers */}
      {openEdition && openEdition.pdfUrl && (
        <EditionFlipbook
          pdfUrl={openEdition.pdfUrl}
          title={openEdition.title}
          onClose={() => setOpenEdition(null)}
        />
      )}

      {/* Subscription Gate Modal — for non-subscribers clicking an edition */}
      <SubscriptionGateModal
        isOpen={gateOpen}
        onClose={() => { setGateOpen(false); setPendingEdition(null); }}
        onSubscribed={async () => {
          setGateOpen(false);
          const target = pendingEdition;
          const { items } = await fetchEditionsPage(1);
          setEditions(items);
          if (target) {
            try {
              const res = await apiFetch(`${API_BASE_URL}/editions/${target.id}`);
              if (res.ok) {
                const fresh = await res.json();
                if (fresh.pdfUrl) {
                  setOpenEdition(fresh);
                }
              }
            } catch (e) {
              console.error(e);
            }
            setPendingEdition(null);
          }
        }}
        context="edition"
      />
    </>
  );
};

export default PreviousEditions;
