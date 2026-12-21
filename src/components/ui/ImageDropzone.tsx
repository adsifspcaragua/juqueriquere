import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import "../styles/ImageDropzone.css";

interface ImageDropzoneProps {
  id: string;
  label?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
}

export default function ImageDropzone({
  id,
  label = "Arraste imagens aqui ou clique para selecionar",
  accept = "image/*",
  multiple = false,
  disabled = false,
  onFiles,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [arrastando, setArrastando] = useState(false);

  const filtrarImagens = (arquivos: File[]) => {
    const imagens = arquivos.filter((arquivo) => arquivo.type.startsWith("image/"));
    if (imagens.length > 0) onFiles(multiple ? imagens : [imagens[0]]);
  };

  const abrirSeletor = () => {
    if (!disabled) inputRef.current?.click();
  };

  const lidarComTecla = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      abrirSeletor();
    }
  };

  const lidarComDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    dragDepthRef.current += 1;
    setArrastando(true);
  };

  const lidarComDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current -= 1;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setArrastando(false);
    }
  };

  const lidarComDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setArrastando(false);
    if (disabled) return;
    filtrarImagens(Array.from(event.dataTransfer.files));
  };

  return (
    <div
      className={`imageDropzone${arrastando ? " isDragging" : ""}${disabled ? " isDisabled" : ""}`}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      onClick={abrirSeletor}
      onKeyDown={lidarComTecla}
      onDragEnter={lidarComDragEnter}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
      }}
      onDragLeave={lidarComDragLeave}
      onDrop={lidarComDrop}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          filtrarImagens(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <span className="imageDropzoneIcon" aria-hidden="true">＋</span>
      <strong>{arrastando ? "Solte as imagens aqui" : label}</strong>
      <small>{multiple ? "Formatos de imagem" : "Uma imagem por vez"}</small>
    </div>
  );
}
