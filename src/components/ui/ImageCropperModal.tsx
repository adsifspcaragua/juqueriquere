import React, { useCallback, useEffect, useState, useRef } from "react";
import '../styles/imageCropperModal.css';

export interface ImageCropperModalProps {
    imageSrc: string;
    onCropComplete: (croppedBlob: Blob) => void;
    onCancel: () => void;
    title?: string;
    aspectRatio?: "circle" | "square" | "wide" | number;
    size?: number;
}

export default function ImageCropperModal({
    imageSrc,
    onCropComplete,
    onCancel,
    title = "Ajustar Imagem",
    aspectRatio = "circle",
    size = 280,
}: ImageCropperModalProps) {
    const [zoom, setZoom] = useState(1);
    const [quarterTurn, setQuarterTurn] = useState(0);
    const [straightenAngle, setStraightenAngle] = useState(0);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [isSettling, setIsSettling] = useState(false);
    const [dragStart, setDragStart] = useState({
        pointerX: 0,
        pointerY: 0,
        offsetX: 0,
        offsetY: 0,
        scaleX: 1,
        scaleY: 1,
    });
    const [cropError, setCropError] = useState<string | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement | null>(null);
    const offsetAnimationRef = useRef<number | null>(null);

    const numericAspectRatio =
        typeof aspectRatio === "number"
            ? aspectRatio
            : aspectRatio === "wide"
                ? 16 / 7
                : 1;
    const canvasHeight = Math.round(size / numericAspectRatio);
    const totalRotation = quarterTurn + straightenAngle;

    const getImageDimensions = useCallback((zoomLevel: number, angleDegrees: number) => {
        const img = imageRef.current;
        if (!img) return null;

        const radians = angleDegrees * Math.PI / 180;
        const cos = Math.abs(Math.cos(radians));
        const sin = Math.abs(Math.sin(radians));
        const requiredWidth = size * cos + canvasHeight * sin;
        const requiredHeight = size * sin + canvasHeight * cos;
        const scale = Math.max(requiredWidth / img.width, requiredHeight / img.height) * zoomLevel;

        return {
            drawWidth: img.width * scale,
            drawHeight: img.height * scale,
        };
    }, [canvasHeight, size]);

    const clampOffset = useCallback((
        candidate: { x: number; y: number },
        zoomLevel: number,
        angleDegrees: number
    ) => {
        const dimensions = getImageDimensions(zoomLevel, angleDegrees);
        if (!dimensions) return candidate;

        const radians = angleDegrees * Math.PI / 180;
        const cos = Math.abs(Math.cos(radians));
        const sin = Math.abs(Math.sin(radians));
        const marginX = Math.max(0, (dimensions.drawWidth - (size * cos + canvasHeight * sin)) / 2);
        const marginY = Math.max(0, (dimensions.drawHeight - (size * sin + canvasHeight * cos)) / 2);
        const projectedX = cos * Math.abs(candidate.x) + sin * Math.abs(candidate.y);
        const projectedY = sin * Math.abs(candidate.x) + cos * Math.abs(candidate.y);
        const scale = Math.min(
            1,
            projectedX > 0 ? marginX / projectedX : 1,
            projectedY > 0 ? marginY / projectedY : 1
        );

        return { x: candidate.x * scale, y: candidate.y * scale };
    }, [canvasHeight, getImageDimensions, size]);

    const limitDragOffset = useCallback((
        candidate: { x: number; y: number },
        zoomLevel: number,
        angleDegrees: number
    ) => {
        const clamped = clampOffset(candidate, zoomLevel, angleDegrees);
        const overflowX = candidate.x - clamped.x;
        const overflowY = candidate.y - clamped.y;
        const overflow = Math.hypot(overflowX, overflowY);
        if (overflow === 0) return candidate;

        const elasticDistance = Math.min(32, overflow) / overflow;
        return {
            x: clamped.x + overflowX * elasticDistance,
            y: clamped.y + overflowY * elasticDistance,
        };
    }, [clampOffset]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        const img = imageRef.current;
        if (!canvas || !img) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const dimensions = getImageDimensions(zoom, totalRotation);
        if (!dimensions) return;
        const { drawWidth, drawHeight } = dimensions;

        canvas.width = size;
        canvas.height = canvasHeight;

        ctx.clearRect(0, 0, size, canvasHeight);
        ctx.save();

        // Máscara
        ctx.beginPath();
        if (aspectRatio === "circle") {
            ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        } else {
            ctx.rect(0, 0, size, canvasHeight);
        }
        ctx.clip();

        ctx.fillStyle = "#090d0b";
        ctx.fillRect(0, 0, size, canvasHeight);

        ctx.translate(size / 2 + offset.x, canvasHeight / 2 + offset.y);
        ctx.rotate(totalRotation * Math.PI / 180);
        ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        ctx.restore();
    }, [aspectRatio, canvasHeight, getImageDimensions, offset, size, totalRotation, zoom]);

    const drawRef = useRef(draw);

    useEffect(() => {
        drawRef.current = draw;
    }, [draw]);

    useEffect(() => {
        let isCurrentImage = true;
        const img = new Image();
        if (/^https?:\/\//i.test(imageSrc)) {
            img.crossOrigin = "anonymous";
        }
        img.onload = () => {
            if (!isCurrentImage) return;
            imageRef.current = img;
            setCropError(null);
            drawRef.current();
        };
        img.onerror = () => {
            if (isCurrentImage) {
                setCropError("Não foi possível carregar a imagem para o recorte.");
            }
        };
        img.src = imageSrc;

        return () => {
            isCurrentImage = false;
            img.onload = null;
            img.onerror = null;
        };
    }, [imageSrc]);

    useEffect(() => {
        draw();
    }, [draw]);

    useEffect(() => () => {
        if (offsetAnimationRef.current !== null) {
            cancelAnimationFrame(offsetAnimationRef.current);
        }
    }, []);

    const animateOffsetTo = (target: { x: number; y: number }) => {
        if (offsetAnimationRef.current !== null) {
            cancelAnimationFrame(offsetAnimationRef.current);
        }

        if (Math.abs(offset.x - target.x) < 0.25 && Math.abs(offset.y - target.y) < 0.25) {
            offsetAnimationRef.current = null;
            setIsSettling(false);
            setOffset(target);
            return;
        }

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            offsetAnimationRef.current = null;
            setIsSettling(false);
            setOffset(target);
            return;
        }

        const start = offset;
        const startTime = performance.now();
        const duration = 240;
        setIsSettling(true);

        const animate = (time: number) => {
            const progress = Math.min(1, (time - startTime) / duration);
            const easedProgress = 1 - Math.pow(1 - progress, 3);

            setOffset({
                x: start.x + (target.x - start.x) * easedProgress,
                y: start.y + (target.y - start.y) * easedProgress,
            });

            if (progress < 1) {
                offsetAnimationRef.current = requestAnimationFrame(animate);
            } else {
                offsetAnimationRef.current = null;
                setIsSettling(false);
            }
        };

        offsetAnimationRef.current = requestAnimationFrame(animate);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        if (offsetAnimationRef.current !== null) {
            cancelAnimationFrame(offsetAnimationRef.current);
            offsetAnimationRef.current = null;
        }

        setIsSettling(false);
        e.currentTarget.setPointerCapture(e.pointerId);
        setCropError(null);
        setIsDragging(true);
        setDragStart({
            pointerX: e.clientX,
            pointerY: e.clientY,
            offsetX: offset.x,
            offsetY: offset.y,
            scaleX: size / rect.width,
            scaleY: canvasHeight / rect.height,
        });
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        setOffset(limitDragOffset({
            x: dragStart.offsetX + (e.clientX - dragStart.pointerX) * dragStart.scaleX,
            y: dragStart.offsetY + (e.clientY - dragStart.pointerY) * dragStart.scaleY,
        }, zoom, totalRotation));
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setIsDragging(false);
        animateOffsetTo(clampOffset(offset, zoom, totalRotation));
    };

    const rotateImage = (degrees: number) => {
        const nextQuarterTurn = (quarterTurn + degrees + 360) % 360;
        setQuarterTurn(nextQuarterTurn);
        animateOffsetTo(clampOffset(offset, zoom, nextQuarterTurn + straightenAngle));
    };

    const changeStraightenAngle = (angle: number) => {
        setStraightenAngle(angle);
        animateOffsetTo(clampOffset(offset, zoom, quarterTurn + angle));
    };

    const inclinationPercent = ((straightenAngle + 15) / 30) * 100;
    const inclinationTrack = straightenAngle < 0
        ? `linear-gradient(to right, #59645e 0%, #59645e ${inclinationPercent}%, var(--verdeEscuro) ${inclinationPercent}%, var(--verdeEscuro) 50%, #59645e 50%, #59645e 100%)`
        : `linear-gradient(to right, #59645e 0%, #59645e 50%, var(--verdeEscuro) 50%, var(--verdeEscuro) ${inclinationPercent}%, #59645e ${inclinationPercent}%, #59645e 100%)`;

    const handleConfirm = () => {
        const canvas = canvasRef.current;
        if (!canvas || isDragging || isSettling) return;

        try {
            canvas.toBlob((blob) => {
                if (blob) {
                    onCropComplete(blob);
                } else {
                    setCropError("Não foi possível gerar a imagem recortada.");
                }
            }, "image/webp", 0.85);
        } catch (error) {
            console.error("Erro ao gerar a imagem recortada:", error);
            setCropError("Não foi possível gerar a imagem recortada.");
        }
    };

    return (
        <div className="cropper-modal-overlay">
            <section
                className="cropper-modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="cropper-modal-title"
                aria-describedby="cropper-modal-description"
            >
                <header className="cropper-modal-header">
                    <h3 id="cropper-modal-title">{title}</h3>
                    <p id="cropper-modal-description">
                        Arraste a imagem, ajuste o zoom, gire e corrija a inclinação para ajustar o enquadramento.
                    </p>
                </header>
                <div className="cropper-zoom">
                    <div className="cropper-zoom-label">
                        <label htmlFor="cropperZoom">Zoom</label>
                        <output htmlFor="cropperZoom">{Math.round(zoom * 100)}%</output>
                    </div>
                    <input
                        id="cropperZoom"
                        className="cropper-zoom-slider"
                        type="range"
                        min="1"
                        max="3"
                        step="0.05"
                        value={zoom}
                        onChange={(e) => {
                            const nextZoom = parseFloat(e.target.value);
                            setZoom(nextZoom);
                            animateOffsetTo(clampOffset(offset, nextZoom, totalRotation));
                        }}
                    />
                </div>
                <div
                    className={`cropper-stage${isDragging ? " isDragging" : ""}`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                >
                    <div className={`cropper-viewport${aspectRatio === "circle" ? " isCircle" : ""}`}>
                        <canvas
                            ref={canvasRef}
                            aria-label="Pré-visualização do recorte"
                        />
                        <div className="cropper-thirdsGrid" aria-hidden="true">
                            <span className="verticalLine first" />
                            <span className="verticalLine second" />
                            <span className="horizontalLine first" />
                            <span className="horizontalLine second" />
                        </div>
                    </div>
                </div>

                <div className="cropper-edit-controls">
                    <div className="cropper-transform-controls">
                        <button
                            type="button"
                            className="cropper-btn-cancel cropper-rotate-btn"
                            aria-label="Girar 90° à esquerda"
                            title="Girar 90° à esquerda"
                            onClick={() => rotateImage(-90)}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M3 2v6h6" />
                                <path d="M3.05 13A9 9 0 1 0 5.52 5.52L3 8" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            className="cropper-btn-cancel cropper-rotate-btn"
                            aria-label="Girar 90° à direita"
                            title="Girar 90° à direita"
                            onClick={() => rotateImage(90)}
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M21 2v6h-6" />
                                <path d="M20.95 13A9 9 0 1 1 18.48 5.52L21 8" />
                            </svg>
                        </button>
                    </div>

                    <div className="cropper-zoom cropper-inclination">
                        <div className="cropper-zoom-label">
                            <label htmlFor="cropperStraighten">Corrigir inclinação</label>
                            <output htmlFor="cropperStraighten">
                                {straightenAngle.toFixed(1)}°
                            </output>
                        </div>
                        <input
                            id="cropperStraighten"
                            className="cropper-zoom-slider cropper-inclination-slider"
                            type="range"
                            min="-15"
                            max="15"
                            step="0.5"
                            value={straightenAngle}
                            style={{ backgroundImage: inclinationTrack }}
                            onChange={(e) => changeStraightenAngle(parseFloat(e.target.value))}
                        />
                    </div>
                </div>

                {cropError && (
                    <p className="cropper-error" role="alert">
                        {cropError}
                    </p>
                )}

                <div className="cropper-modal-actions">
                    <button type="button" onClick={onCancel} className="cropper-btn-cancel">
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        className="cropper-btn-confirm"
                        disabled={isDragging || isSettling}
                    >
                        Aplicar recorte
                    </button>
                </div>
            </section>
        </div>
    );
}