"use client";

import React from "react";

interface CoverImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  backdropClassName?: string;
  imageClassName?: string;
}

/**
 * Renders a cover image at its full uncropped aspect ratio (`object-contain`)
 * over a soft blurred copy of the same image so uniform card frames never
 * crop portrait posters or wide thumbnails, and never show flat blank bars.
 */
export default function CoverImage({
  src,
  alt,
  priority = false,
  backdropClassName = "",
  imageClassName = "",
}: CoverImageProps) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`absolute inset-0 z-0 w-full h-full object-cover scale-125 blur-2xl opacity-85 brightness-95 saturate-110 pointer-events-none select-none transition-transform duration-500 ease-out ${backdropClassName}`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`absolute inset-0 z-[1] w-full h-full object-contain object-center pointer-events-none select-none ${imageClassName}`}
      />
    </>
  );
}
