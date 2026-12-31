"use client";

import React, { useEffect, useState } from "react";
import { API_BASE_URL, apiFetch, formatAssetUrl } from "@/lib/config";

const PRIVATE_PATH = "/uploads/student-ids/";

/** Private ID cards can only be opened by a signed-in editor or admin. */
export const isPrivateStudentId = (url?: string | null): boolean => Boolean(url?.includes(PRIVATE_PATH));

/** An address the browser can show. Private cards are downloaded with the editor's sign-in first. */
function useStudentIdSource(url: string) {
  const isPrivate = isPrivateStudentId(url);
  const [loaded, setLoaded] = useState<{ url: string; source: string | null } | null>(null);

  useEffect(() => {
    if (!isPrivate) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    const fileName = url.split(PRIVATE_PATH)[1];

    apiFetch(`${API_BASE_URL}/uploads/student-id/${encodeURIComponent(fileName)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setLoaded({ url, source: objectUrl });
      })
      .catch((err) => {
        console.error("Could not load student ID card:", err);
        if (!cancelled) setLoaded({ url, source: null });
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, isPrivate]);

  if (!isPrivate) return { source: formatAssetUrl(url), failed: false };
  const current = loaded?.url === url ? loaded : null;
  return { source: current?.source ?? null, failed: current !== null && current.source === null };
}

export const StudentIdImage: React.FC<{ url: string; alt: string; className?: string }> = ({
  url,
  alt,
  className,
}) => {
  const { source, failed } = useStudentIdSource(url);
  if (!source) {
    return (
      <span className="p-2 text-center text-[10px] font-medium text-gray-400">
        {failed ? "Could not load ID card" : "Loading…"}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={source} alt={alt} className={className} />;
};

export const StudentIdLink: React.FC<{
  url: string;
  title?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ url, title, className, children }) => {
  const { source } = useStudentIdSource(url);
  if (!source) return null;
  return (
    <a href={source} target="_blank" rel="noreferrer" className={className} title={title}>
      {children}
    </a>
  );
};
