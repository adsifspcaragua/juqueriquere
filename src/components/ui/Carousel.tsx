import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import '../styles/Carousel.css';

interface CarouselProps {
  items: ReactNode[];
  ariaLabel?: string;
  itemWidth?: string;
  gap?: number;
  showControls?: boolean;
  className?: string;
}

export default function Carousel({
  items,
  ariaLabel = 'Carrossel',
  itemWidth = '100%',
  gap = 10,
  showControls = true,
  className = '',
}: CarouselProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const [canMovePrevious, setCanMovePrevious] = useState(false);
  const [canMoveNext, setCanMoveNext] = useState(items.length > 1);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const updateControls = () => {
      const tolerance = 2;
      setCanMovePrevious(viewport.scrollLeft > tolerance);
      setCanMoveNext(
        viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - tolerance,
      );
    };

    const handleScroll = () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(updateControls);
    };

    updateControls();
    viewport.addEventListener('scroll', handleScroll, { passive: true });

    const observer = new ResizeObserver(updateControls);
    observer.observe(viewport);

    return () => {
      viewport.removeEventListener('scroll', handleScroll);
      observer.disconnect();
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [items.length]);

  const move = (direction: -1 | 1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const firstItem = viewport.querySelector<HTMLElement>('.carouselSimpleItem');
    const distance = firstItem?.getBoundingClientRect()?.width
      ?? viewport.clientWidth;

    viewport.scrollBy({
      left: distance * direction + gap * direction,
      behavior: 'smooth',
    });
  };

  const style = {
    '--carousel-item-width': itemWidth,
    '--carousel-gap': `${gap}px`,
  } as CSSProperties;

  return (
    <div className={`carouselSimple ${className}`.trim()} style={style}>
      <div
        ref={viewportRef}
        className="carouselSimpleViewport"
        role="region"
        aria-label={ariaLabel}
        aria-roledescription="carrossel"
      >
        {items.map((item, index) => (
          <div
            className="carouselSimpleItem"
            role="group"
            aria-label={`Item ${index + 1} de ${items.length}`}
            key={index}
          >
            {item}
          </div>
        ))}
      </div>

      {showControls && items.length > 1 && (
        <div className="carouselSimpleControls" aria-hidden="false">
          <button
            type="button"
            className="carouselSimpleControl"
            aria-label="Anterior"
            disabled={!canMovePrevious}
            onClick={() => move(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="carouselSimpleControl"
            aria-label="Próximo"
            disabled={!canMoveNext}
            onClick={() => move(1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}