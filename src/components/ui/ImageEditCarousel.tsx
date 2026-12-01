import { useEffect, useRef, useState, type ReactNode } from "react";
import type { TextareaHTMLAttributes } from "react";
import { icons } from "./icons";
import "../styles/ImageEditCarousel.css";

interface ImageEditCarouselAltTextProps
    extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> {
    value: string;
    onChange: (value: string) => void;
}

export function ImageEditCarouselAltText({
    value,
    onChange,
    ...props
}: ImageEditCarouselAltTextProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        if (!expanded) {
            textarea.style.height = "40px";
            return;
        }

        textarea.style.height = `${textarea.scrollHeight}px`;
    }, [expanded, value]);

    return (
        <textarea
            {...props}
            ref={textareaRef}
            rows={1}
            className={`imageEditCarouselAltText${expanded ? " isExpanded" : ""}`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onMouseEnter={() => setExpanded(true)}
            onMouseLeave={(event) => {
                setExpanded(event.currentTarget === document.activeElement);
            }}
            onFocus={() => setExpanded(true)}
            onBlur={(event) => {
                setExpanded(event.currentTarget.matches(":hover"));
            }}
        />
    );
}

export interface ImageEditCarouselItem {
    key: string | number;
    src: string;
    alt: string;
    removeLabel: string;
    onRemove: () => void;
    details?: ReactNode;
}

interface ImageEditCarouselProps {
    items: ImageEditCarouselItem[];
    disabled?: boolean;
}

export default function ImageEditCarousel({
    items,
    disabled = false,
}: ImageEditCarouselProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;

        const updateScrollState = () => {
            setCanScrollLeft(track.scrollLeft > 1);
            setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
        };

        const animationFrame = window.requestAnimationFrame(updateScrollState);
        track.addEventListener("scroll", updateScrollState, { passive: true });
        window.addEventListener("resize", updateScrollState);

        return () => {
            window.cancelAnimationFrame(animationFrame);
            track.removeEventListener("scroll", updateScrollState);
            window.removeEventListener("resize", updateScrollState);
        };
    }, [items.length]);

    const scrollTrack = (direction: -1 | 1) => {
        const track = trackRef.current;
        if (!track) return;

        const firstCard = track.querySelector<HTMLElement>(".imageEditCarouselCard");
        if (!firstCard) return;

        const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
        const cardDistance = firstCard.getBoundingClientRect().width + gap;

        track.scrollBy({
            left: cardDistance * direction,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "auto"
                : "smooth",
        });
    };

    return (
        <div className="imageEditCarousel">
            {canScrollLeft && (
                <div
                    className="imageEditCarouselFade imageEditCarouselFadeLeft"
                    aria-hidden="true"
                />
            )}
            {canScrollLeft && (
                <button
                    type="button"
                    className="imageEditCarouselArrow imageEditCarouselArrowLeft"
                    aria-label="Mostrar imagens anteriores"
                    onClick={() => scrollTrack(-1)}
                >
                    <img src={icons.default.Left} alt="" />
                </button>
            )}

            <div
                className={`imageEditCarouselTrack${canScrollLeft ? " hasOverflowLeft" : ""}${canScrollRight ? " hasOverflowRight" : ""}`}
                ref={trackRef}
            >
                {items.map((item) => (
                    <article className="imageEditCarouselCard" key={item.key}>
                        <div className="imageEditCarouselMedia">
                            <img src={item.src} alt={item.alt} />
                            <button
                                type="button"
                                className="imageEditCarouselRemove"
                                aria-label={item.removeLabel}
                                title={item.removeLabel}
                                onClick={item.onRemove}
                                disabled={disabled}
                            >
                                <img src={icons.dark.Trash} alt="" />
                            </button>
                        </div>
                        {item.details}
                    </article>
                ))}
            </div>

            {canScrollRight && (
                <div
                    className="imageEditCarouselFade imageEditCarouselFadeRight"
                    aria-hidden="true"
                />
            )}
            {canScrollRight && (
                <button
                    type="button"
                    className="imageEditCarouselArrow imageEditCarouselArrowRight"
                    aria-label="Mostrar próximas imagens"
                    onClick={() => scrollTrack(1)}
                >
                    <img src={icons.default.Right} alt="" />
                </button>
            )}
        </div>
    );
}
