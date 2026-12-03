"use client";

import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { Dialog } from "@/components/ui/Dialog";
import type { PropertyImage } from "@/types/property";

const arrow = "absolute top-1/2 flex size-12 -translate-y-1/2 items-center justify-center bg-ivory text-charcoal hover:bg-white";

export function Gallery({ images, title }: { images: PropertyImage[]; title: string }) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = images[index];
  const step = (by: number) => setIndex((i) => (i + by + images.length) % images.length);

  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  };
  const swipe = {
    onTouchStart: (e: TouchEvent) => { touchStart.current = e.touches[0].clientX; },
    onTouchEnd: (e: TouchEvent) => {
      const distance = e.changedTouches[0].clientX - touchStart.current;
      if (Math.abs(distance) > 40) step(distance < 0 ? 1 : -1);
    },
  };
  const controls = (
    <>
      <button type="button" aria-label="Previous photo" className={`${arrow} left-3`} onClick={() => step(-1)}><ChevronLeft aria-hidden /></button>
      <button type="button" aria-label="Next photo" className={`${arrow} right-3`} onClick={() => step(1)}><ChevronRight aria-hidden /></button>
    </>
  );

  return (
    <section aria-label={`Photographs of ${title}`} onKeyDown={keys}>
      <div className="relative aspect-[4/3] bg-sand md:aspect-[16/9]" {...swipe}>
        <Image src={current.src} alt={current.alt} fill preload={index === 0} sizes="(min-width: 1312px) 1232px, 130vw" className="object-cover" />
        {controls}
        <p aria-live="polite" className="eyebrow absolute bottom-3 left-3 bg-ivory px-3 py-1.5">Photo {index + 1} of {images.length}</p>
        <button type="button" onClick={() => dialog.current?.showModal()} className="eyebrow absolute right-3 bottom-3 flex min-h-11 items-center gap-2 bg-ivory px-4 hover:bg-white">
          <Expand aria-hidden size={16} /> Enlarge
        </button>
      </div>
      <ul className="mt-3 grid grid-cols-5 gap-2 md:gap-3">
        {images.map((image, i) => (
          <li key={image.src}>
            <button
              type="button"
              aria-label={`Show photo ${i + 1}: ${image.alt}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className="relative block aspect-[4/3] min-h-11 w-full opacity-60 transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-forest"
            >
              <Image src={image.src} alt="" fill sizes="(min-width: 1312px) 260px, 25vw" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <Dialog ref={dialog} variant="wide" title={`Photo ${index + 1} of ${images.length}`}>
        <div className="relative aspect-[3/2]" {...swipe}>
          <Image src={current.src} alt={current.alt} fill sizes="(min-width: 1024px) 1100px, 100vw" className="object-contain" />
          {controls}
        </div>
        <p className="mt-4 text-sm text-stone">{current.alt}. Illustrative photograph.</p>
      </Dialog>
    </section>
  );
}
