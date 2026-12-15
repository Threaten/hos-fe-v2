"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * A bake's photos (CMS "Our bakes" > Photos) that slide sideways: swipe or scroll on a phone or a
 * trackpad, click the left or right half to step, or pick a bar under it. One photo is shown still.
 */
export default function BakeCarousel({
  photos,
  name,
  sizes,
  labels,
}: {
  photos: { src: string; alt: string }[];
  name: string;
  sizes: string;
  labels: { previous: string; next: string; photo: string };
}) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const many = photos.length > 1;

  // Follow the photo in view, however it got there (swipe, scroll or a click)
  useEffect(() => {
    const el = track.current;
    if (!el || !many) return;
    const onScroll = () => setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [many]);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = (i + photos.length) % photos.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative group" role={many ? "region" : undefined} aria-roledescription={many ? "carousel" : undefined} aria-label={many ? name : undefined}>
      <div
        ref={track}
        className="flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ aspectRatio: "4 / 5", background: "var(--paper-2)" }}
      >
        {photos.map((p, i) => (
          <div key={p.src} className="relative shrink-0 w-full h-full snap-center" aria-hidden={many && i !== at ? true : undefined}>
            <Image src={p.src} alt={p.alt} fill sizes={sizes} loading="lazy" className="object-cover" />
          </div>
        ))}
      </div>
      {many && (
        <>
          {/* The two halves step back and forward; no drawn arrows */}
          <button type="button" aria-label={labels.previous} onClick={() => go(at - 1)} className="absolute inset-y-0 left-0 w-1/2 cursor-w-resize" />
          <button type="button" aria-label={labels.next} onClick={() => go(at + 1)} className="absolute inset-y-0 right-0 w-1/2 cursor-e-resize" />
          <div className="absolute inset-x-0 bottom-0 flex gap-1 p-2.5">
            {photos.map((p, i) => (
              <button
                key={p.src}
                type="button"
                aria-label={labels.photo.replace("{n}", String(i + 1))}
                aria-current={i === at ? "true" : undefined}
                onClick={() => go(i)}
                className="h-[3px] flex-1 rounded-full transition-colors duration-300"
                style={{ background: i === at ? "oklch(99% 0 0 / 0.95)" : "oklch(99% 0 0 / 0.4)" }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
