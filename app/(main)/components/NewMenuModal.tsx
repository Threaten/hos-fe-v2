"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getImageProps } from "next/image";
import SkeletonImage from "@/app/components/SkeletonImage";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { useT, useTranslated } from "@/app/i18n/useT";
import CmsText, { hasText, type CmsRichText } from "@/app/components/CmsText";

/** One "What's new" slide from the CMS: a poster, a title and text, or any of them */
export interface UpdateSlide {
  src?: {
    url: string;
    filename: string;
  } | null;
  title?: string | null;
  text?: CmsRichText;
  id?: string;
}

interface NewMenuModalProps {
  images: UpdateSlide[];
  isOpen: boolean;
  onClose: () => void;
  tenantName?: string;
}

const MAIN_SIZES = "(max-width: 768px) 100vw, 80vw";

export default function NewMenuModal({
  images: rawImages,
  isOpen,
  onClose,
  tenantName,
}: NewMenuModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const t = useT();
  // Titles and texts are CMS text: shown in the page's language like the rest of the branch
  const images = useTranslated(rawImages);
  // Thumbnails wait for the main image so they don't compete with it for bandwidth
  const [mainLoaded, setMainLoaded] = useState(false);
  const currentHasImage = Boolean(images[currentIndex]?.src?.url);
  // A slide without a picture has nothing to wait for
  const firstShown = mainLoaded || (isOpen && images.length > 0 && !currentHasImage);

  // Once the first slide is on screen, fetch the other slides' pictures (next one first) so
  // moving through the slides shows them at once instead of loading each one on arrival.
  // Same src, srcset and sizes as the slide itself, so the browser reuses the cached file.
  useEffect(() => {
    if (!isOpen || !firstShown) return;
    const order = images.map((_, i) => (currentIndex + i) % images.length).slice(1);
    order
      .map((i) => images[i]?.src)
      .filter((src): src is NonNullable<UpdateSlide["src"]> => Boolean(src?.url))
      .forEach((src) => {
        const { props } = getImageProps({ src: resolveBackendMediaUrl(src), alt: "", fill: true, sizes: MAIN_SIZES });
        const img = new window.Image();
        if (props.sizes) img.sizes = props.sizes;
        if (props.srcSet) img.srcset = props.srcSet;
        img.src = props.src;
      });
    // Only when the pop-up first has something on screen, not on every slide change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, firstShown, images]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const handlePrevious = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        handlePrevious();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleNext, handlePrevious, onClose]);

  if (!isOpen) {
    return null;
  }

  if (images.length === 0) {
    return null;
  }

  const slide = images[currentIndex];
  const hasWords = Boolean(slide?.title?.trim() || hasText(slide?.text));

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const arrow = (
    <path d="M10 3L5 8l5 5" strokeLinecap="square" />
  );

  return (
    <div
      key={isOpen ? "open" : "closed"}
      className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center px-4 py-8 overflow-y-auto"
      style={{ top: "var(--site-header-h, 0px)", backgroundColor: "color-mix(in oklab, var(--ink) 55%, transparent)" }}
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="updates-heading"
        className="hs-paper hs-fade-in relative w-full max-w-4xl my-auto"
        style={{ ["--reveal-delay" as string]: "0s", borderRadius: 3 }}
      >
        <div className="flex items-start justify-between gap-6 px-5 md:px-9 pt-7 md:pt-9 pb-4">
          <div>
            <p className="hs-note mb-2">{t("Updates")}</p>
            <h2 id="updates-heading" className="hs-title" style={{ color: "var(--ink)" }}>
              {tenantName ? t("What's new at {name}", { name: tenantName.toLowerCase() }) : t("What's new")}
            </h2>
            {images.length > 1 && (
              <p className="hs-label mt-2">
                {currentIndex + 1} / {images.length}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="hs-icon-btn !w-9 !h-9 shrink-0"
            aria-label={t("Close updates")}
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4 rotate-45" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8 2v12M2 8h12" />
            </svg>
          </button>
        </div>

        <div className="relative px-5 md:px-9">
          {slide?.src?.url && (
            <div
              className={`relative w-full flex items-center justify-center ${
                hasWords ? "h-[40vh] md:h-[48vh]" : "h-[52vh] md:h-[60vh]"
              }`}
            >
              <SkeletonImage
                src={resolveBackendMediaUrl(slide.src)}
                alt={slide.title?.trim() || `${tenantName || "Update"} ${currentIndex + 1}`}
                fill
                priority
                sizes={MAIN_SIZES}
                className="object-contain"
                onLoad={() => setMainLoaded(true)}
              />
            </div>
          )}
          {hasWords && (
            <div
              className={`mx-auto max-w-[62ch] ${slide?.src?.url ? "pt-6 text-center" : "py-10 md:py-16 text-center"} ${
                images.length > 1 ? "px-12 md:px-14" : ""
              }`}
            >
              {slide?.title?.trim() && (
                <h3 className="hs-title" style={{ color: "var(--ink)", fontSize: slide?.src?.url ? undefined : "clamp(2rem, 4vw, 3.25rem)", textWrap: "balance" }}>
                  {slide.title}
                </h3>
              )}
              <CmsText
                value={slide?.text}
                className={`mx-auto ${slide?.src?.url ? "mt-3" : "mt-5 max-w-[52ch]"}`}
                paragraphClassName="hs-lead mx-auto mt-3 first:mt-0"
              />
            </div>
          )}

          {images.length > 1 && (
            <>
              <button
                onClick={handlePrevious}
                className="hs-icon-btn absolute left-2 md:left-4 top-1/2 -translate-y-1/2"
                aria-label={t("Previous update")}
              >
                <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{arrow}</svg>
              </button>
              <button
                onClick={handleNext}
                className="hs-icon-btn absolute right-2 md:right-4 top-1/2 -translate-y-1/2"
                aria-label={t("Next update")}
              >
                <svg viewBox="0 0 16 16" className="w-4 h-4 rotate-180" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{arrow}</svg>
              </button>
            </>
          )}
        </div>

        {images.length > 1 ? (
          <div className="px-5 md:px-9 pt-5 pb-7 md:pb-9">
            <div className="flex gap-3 overflow-x-auto py-2 px-1">
              {images.map((image, index) => (
                <button
                  key={image.id || index}
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Show update ${index + 1}`}
                  aria-current={currentIndex === index ? "true" : undefined}
                  className="relative shrink-0 w-16 h-16 md:w-[72px] md:h-[72px] overflow-hidden transition-opacity duration-300"
                  style={{
                    outline: currentIndex === index ? "2px solid var(--pen)" : "none",
                    outlineOffset: 3,
                    borderRadius: 3,
                    opacity: currentIndex === index ? 1 : 0.55,
                  }}
                >
                  {image.src?.url ? (
                    firstShown && (
                      <SkeletonImage
                        src={resolveBackendMediaUrl(image.src)}
                        alt=""
                        fill
                        quality={60}
                        sizes="80px"
                        className="object-cover"
                      />
                    )
                  ) : (
                    <span
                      className="hs-label absolute inset-0 flex items-center justify-center p-1.5 text-center leading-tight overflow-hidden"
                      style={{ border: "1px solid var(--line)", borderRadius: 3, color: "var(--ink)" }}
                    >
                      {image.title?.trim() || index + 1}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-7 md:h-9" />
        )}
      </div>
    </div>
  );
}
