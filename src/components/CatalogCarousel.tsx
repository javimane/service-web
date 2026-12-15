"use client";

import { Children, useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useCarouselDrag from "@/hooks/useCarouselDrag";
import "./CatalogCarousel.css";

type Props = {
  label: string;
  trackClassName: string;
  children: ReactNode;
};

export default function CatalogCarousel({ label, trackClassName, children }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const { showLeftArrow, showRightArrow, scrollCarousel, updateArrowVisibility } =
    useCarouselDrag(track, ":scope > *");
  const count = Children.count(children);

  useEffect(() => {
    updateArrowVisibility();
  }, [count, updateArrowVisibility]);

  return (
    <div className="catalog-carousel">
      <button
        type="button"
        className="carousel-control carousel-control--left"
        disabled={!showLeftArrow}
        aria-label={`Anterior en ${label}`}
        onClick={() => scrollCarousel(-1)}
      >
        <ChevronLeft size={22} aria-hidden="true" />
      </button>
      <div
        ref={track}
        className={`catalog-carousel__track ${trackClassName}`}
        role="group"
        aria-label={label}
        tabIndex={0}
        onScroll={updateArrowVisibility}
      >
        {children}
      </div>
      <button
        type="button"
        className="carousel-control carousel-control--right"
        disabled={!showRightArrow}
        aria-label={`Siguiente en ${label}`}
        onClick={() => scrollCarousel(1)}
      >
        <ChevronRight size={22} aria-hidden="true" />
      </button>
    </div>
  );
}
