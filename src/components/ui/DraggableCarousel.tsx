import { useRef, useState, useEffect, isValidElement, type ReactNode } from 'react';
import SimpleButton from './buttons/SimpleButton';
import '../styles/DraggableCarousel.css';

interface CarouselProps {
    items: ReactNode[];
    activeId?: string | number;
    onChange?: (id: string | number) => void;
    emptyImage?: string;
}

const NativeCarousel = ({
    items,
    activeId,
    onChange,
    emptyImage,
}: CarouselProps) => {
    const [internalIndex, setInternalIndex] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const scrollTimeout = useRef<number | null>(null);

    const getCardOffset = (idx: number): number => {
        const container = containerRef.current;
        const card = container?.children[idx] as HTMLElement | undefined;
        if (!container || !card) return 0;

        const containerRect = container.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const scrollPadding = Number.parseFloat(getComputedStyle(container).scrollPaddingLeft) || 0;
        return container.scrollLeft
            + cardRect.left
            - containerRect.left
            - container.clientLeft
            - scrollPadding;
    };

    const getIdFromIndex = (idx: number): string | number => {
        const currentItem = items[idx];
        if (isValidElement(currentItem)) {
            const props = currentItem.props as {
                id?: string | number;
                ponto?: { id?: string | number; nome?: string };
            };
            if (props.id !== undefined) return props.id;
            if (props.ponto?.nome !== undefined) return props.ponto.nome;
            if (props.ponto?.id !== undefined) return props.ponto.id;
        }
        return idx;
    };

    const getIdFromItem = (item: ReactNode): string | number | undefined => {
        if (!isValidElement(item)) return undefined;

        const props = item.props as {
            id?: string | number;
            ponto?: { id?: string | number; nome?: string };
        };
        return props.id ?? props.ponto?.nome ?? props.ponto?.id;
    };

    const getIndexFromId = (id?: string | number): number => {
        if (id === undefined || items.length === 0) return -1;
        return items.findIndex((item) => {
            const itemId = getIdFromItem(item);
            return itemId !== undefined && String(itemId) === String(id);
        });
    };

    // Resolve o índice atual durante a renderização, impedindo dupla renderização
    const computedIndexFromProp = getIndexFromId(activeId);
    const isControlled = activeId !== undefined;
    const currentIndex = isControlled
        ? Math.max(0, computedIndexFromProp)
        : Math.min(Math.max(0, internalIndex), Math.max(0, items.length - 1));

    useEffect(() => {
        const container = containerRef.current;
        if (!isControlled || !container) return;

        const targetOffset = getCardOffset(currentIndex);
        if (Math.abs(targetOffset - container.scrollLeft) > 1) {
            container.scrollTo({
                left: targetOffset,
                behavior: 'smooth',
            });
        }
    }, [isControlled, currentIndex]);

    useEffect(() => {
        return () => {
            if (scrollTimeout.current !== null) {
                window.clearTimeout(scrollTimeout.current);
            }
        };
    }, []);

    const scrollToIndex = (newIndex: number) => {
        if (newIndex < 0 || newIndex >= items.length) return;

        if (isControlled) {
            onChange?.(getIdFromIndex(newIndex));
            return;
        }

        setInternalIndex(newIndex);
        containerRef.current?.scrollTo({
            left: getCardOffset(newIndex),
            behavior: 'smooth',
        });
        onChange?.(getIdFromIndex(newIndex));
    };

    const handleArrow = (event: React.MouseEvent<HTMLElement>, direction: number) => {
        event.preventDefault();
        event.stopPropagation();
        scrollToIndex(currentIndex + direction);
    };

    const handleScroll = () => {
        if (scrollTimeout.current) {
            clearTimeout(scrollTimeout.current);
        }

        scrollTimeout.current = window.setTimeout(() => {
            const container = containerRef.current;
            if (!container || items.length === 0) return;

            const containerRect = container.getBoundingClientRect();
            const scrollPadding = Number.parseFloat(getComputedStyle(container).scrollPaddingLeft) || 0;
            const newIndex = Array.from(container.children).reduce((closestIndex, child, index) => {
                const childRect = child.getBoundingClientRect();
                const currentDistance = Math.abs(
                    childRect.left - containerRect.left - container.clientLeft - scrollPadding
                );
                const closestRect = container.children[closestIndex].getBoundingClientRect();
                const closestDistance = Math.abs(
                    closestRect.left - containerRect.left - container.clientLeft - scrollPadding
                );
                return currentDistance < closestDistance ? index : closestIndex;
            }, 0);

            if (newIndex !== currentIndex && newIndex >= 0 && newIndex < items.length) {
                if (!isControlled) {
                    setInternalIndex(newIndex);
                }
                onChange?.(getIdFromIndex(newIndex));
            }
        }, 250);
    };

    return (
        <div className="carrosselContainer">
            {currentIndex > 0 && (
                <div className="carrosselFade vertical center justifyCenter" id="left">
                    <div className="circleButton left">
                        <SimpleButton
                            icon="Left"
                            onClick={(event) => handleArrow(event, -1)}
                        />
                    </div>
                </div>
            )}

            <div
                ref={containerRef}
                className="carrossel"
                onScroll={handleScroll}
            >
                {items.length > 0 ? (
                    items.map((item, idx) => (
                        <div
                            key={isValidElement(item) && item.key !== null ? item.key : idx}
                            className="carrosselCard carrosselCardFrame"
                        >
                            {item}
                        </div>
                    ))
                ) : emptyImage ? (
                    <div className="carrosselCard empty">
                        <img
                            src={emptyImage}
                            alt="Nenhuma imagem disponível"
                        />
                    </div>
                ) : null}
            </div>

            {currentIndex < items.length - 1 && items.length > 0 && (
                <div className="carrosselFade vertical center justifyCenter" id='right'>
                    <div className="circleButton right">
                        <SimpleButton
                            icon="Right"
                            onClick={(event) => handleArrow(event, 1)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default NativeCarousel;
