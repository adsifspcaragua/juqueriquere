import React, { useEffect, useState } from "react";
import {
  createRecord,
  deleteFiles,
  deleteWhere,
  getLike,
  getPublicUrl,
  supabase,
  uploadFile,
} from "../../../lib/services/crud";
import { db, type EspacoParqueDB, type SobreDB } from "../../../lib/dexie";
import imgNotFound from "../../../assets/img/imgNotFound.webp";
import bannerInicioPadrao from "../../../assets/img/inicio-bg.webp";
import { motion } from "framer-motion";

import "../../_styles/admin.css";
import "../../../style.css";

import SimpleButton from "../../../components/ui/buttons/SimpleButton";
import AutoResizeTextarea from "../../../utils/AutoResizeTextarea";
import ProtectedRoute from "../../../components/Protected.tsx";
import NativeCarousel from "../../../components/ui/DraggableCarousel";
import ImageCropperModal from "../../../components/ui/ImageCropperModal";
import Switch from "../../../components/ui/buttons/Switch";
import { createPortal } from "react-dom";
import ImageDropzone from "../../../components/ui/ImageDropzone.tsx";

interface ImagemGaleriaDB {
  id: number;
  caminho_arquivo: string;
  legenda?: string | null;
  trilha_id?: number | null;
  ponto_interesse_id?: number | null;
}

export default function EditarSobre() {
  const [sobre, setSobre] = useState<SobreDB | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [espacos, setEspacos] = useState<EspacoParqueDB[]>([]);
  const [imagensEspacos, setImagensEspacos] = useState<Record<number, string>>({});
  const [imagensGaleria, setImagensGaleria] = useState<ImagemGaleriaDB[]>([]);
  const [novaImagemGaleria, setNovaImagemGaleria] = useState<File | null>(null);
  const [legendaGaleria, setLegendaGaleria] = useState("");
  const [salvandoGaleria, setSalvandoGaleria] = useState(false);
  const [removendoImagemGaleria, setRemovendoImagemGaleria] = useState<number | null>(null);

  const [adicionandoEspaco, setAdicionandoEspaco] = useState(false);
  const [editandoEspaco, setEditandoEspaco] = useState<EspacoParqueDB | null>(null);

  const [novoEspaco, setNovoEspaco] = useState({
    titulo: "",
    descricao: "",
    imagem: null as File | null,
  });

  const [imagemEdicao, setImagemEdicao] = useState<File | null>(null);
  const [salvandoEspaco, setSalvandoEspaco] = useState(false);
  const [removendoEspaco, setRemovendoEspaco] = useState<number | null>(null);
  const [arrastandoEspacoId, setArrastandoEspacoId] = useState<number | null>(null);
  const [alvoArrasteEspacoId, setAlvoArrasteEspacoId] = useState<number | null>(null);
  const [salvandoOrdemEspacos, setSalvandoOrdemEspacos] = useState(false);
  const imagemBlobUrlsRef = React.useRef(new Map<number, string>());
  const modalEspacoAberto = adicionandoEspaco || editandoEspaco !== null;

  const [bannerInicio, setBannerInicio] = useState<ImagemGaleriaDB | null>(null);
  const [novoBannerInicio, setNovoBannerInicio] = useState<Blob | null>(null);
  const [previewBannerInicio, setPreviewBannerInicio] = useState<string | null>(null);
  const [textoBannerInicio, setTextoBannerInicio] = useState("");
  const [salvandoBannerInicio, setSalvandoBannerInicio] = useState(false);
  const [cropBannerSrc, setCropBannerSrc] = useState<string | null>(null);
  const [cropBannerAberto, setCropBannerAberto] = useState(false);
  const [modoPreviewBanner, setModoPreviewBanner] = useState("Depois");
  const [previewBannerAberto, setPreviewBannerAberto] = useState(false);
  const iframePreviewRef = React.useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    carregarSobre();
    carregarEspacos();
    carregarImagensGaleria();
    carregarBannerInicio();
  }, []);

  useEffect(() => {
    if (!previewBannerAberto) return;

    iframePreviewRef.current?.contentWindow?.postMessage(
      {
        type: "homepage-banner-preview",
        bannerUrl:
          modoPreviewBanner === "Depois"
            ? previewBannerInicio
            : bannerInicio
              ? obterUrlImagem(bannerInicio.caminho_arquivo)
              : null,
        bannerText:
          modoPreviewBanner === "Depois"
            ? textoBannerInicio
            : sobre?.descricao_banner_inicio || null,
      },
      window.location.origin
    );
  }, [
    modoPreviewBanner,
    bannerInicio,
    previewBannerAberto,
    previewBannerInicio,
    textoBannerInicio,
    sobre?.descricao_banner_inicio,
  ]);

  useEffect(() => {
    const blobUrls = imagemBlobUrlsRef.current;
    return () => {
      for (const url of blobUrls.values()) {
        URL.revokeObjectURL(url);
      }
      blobUrls.clear();
    };
  }, []);

  useEffect(() => {
    if (!modalEspacoAberto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const lidarComTecla = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || salvandoEspaco) return;
      setAdicionandoEspaco(false);
      setEditandoEspaco(null);
      setImagemEdicao(null);
    };

    window.addEventListener("keydown", lidarComTecla);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", lidarComTecla);
    };
  }, [modalEspacoAberto, salvandoEspaco]);

  function enviarBannerParaPreview() {
    iframePreviewRef.current?.contentWindow?.postMessage(
      {
        type: "homepage-banner-preview",
        bannerUrl:
          modoPreviewBanner === "Depois"
            ? previewBannerInicio
            : bannerInicio
              ? obterUrlImagem(bannerInicio.caminho_arquivo)
              : null,
        bannerText:
          modoPreviewBanner === "Depois"
            ? textoBannerInicio
            : sobre?.descricao_banner_inicio || null,
      },
      window.location.origin
    );
  }

  // Helpers auxiliares offline/online
  function isNetworkError(error: any): boolean {
    return (
      !navigator.onLine ||
      error?.message?.includes("Failed to fetch") ||
      error?.message?.includes("network") ||
      error?.status === 0
    );
  }

  function obterExtensao(arquivo: File) {
    return arquivo.name.split(".").pop()?.toLowerCase() || "webp";
  }

  function converterArquivoParaBase64(file: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  }

  function obterUrlImagem(caminhoOuUrl: string) {
    if (!caminhoOuUrl) return "";
    if (
      caminhoOuUrl.startsWith("data:") ||
      caminhoOuUrl.startsWith("blob:") ||
      caminhoOuUrl.startsWith("http")
    ) {
      return caminhoOuUrl;
    }
    return getPublicUrl(caminhoOuUrl);
  }

  // --- CARREGAMENTO DE DADOS ---
  async function carregarSobre() {
    setCarregando(true);
    try {
      // 1. Tenta carregar do Dexie primeiro
      if (db.sobre) {
        const sobreLocal = await db.sobre.toArray();
        if (sobreLocal.length > 0) {
          setSobre(sobreLocal[0] as SobreDB);
          setTextoBannerInicio(sobreLocal[0].descricao_banner_inicio || "");
          setCarregando(false);
        }
      }

      // 2. Busca do Supabase se online
      if (navigator.onLine) {
        const { data, error } = await supabase
          .from("sobre")
          .select("*")
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          setSobre(data as SobreDB);
          setTextoBannerInicio(data.descricao_banner_inicio || "");
          if (db.sobre) {
            await db.sobre.clear();
            await db.sobre.put(data as SobreDB);
          }
        }
      }
    } catch (error: any) {
      console.error("Erro ao carregar informações do parque:", error);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarEspacos() {
    try {
      // 1. Dexie local
      if (db.espacos_parque) {
        const espacosLocais = await db.espacos_parque.toArray();
        if (espacosLocais.length > 0) {
          const ordenados = espacosLocais.sort((a, b) => a.ordem - b.ordem);
          setEspacos(ordenados);
          await carregarImagensEspacos(ordenados, false);
        }
      }

      // 2. Supabase
      if (navigator.onLine) {
        const { data, error } = await supabase
          .from("espacos_parque")
          .select("*")
          .order("ordem", { ascending: true });

        if (error) throw error;
        if (data) {
          setEspacos(data);
          await carregarImagensEspacos(data);
          if (db.espacos_parque) {
            await db.espacos_parque.clear();
            await db.espacos_parque.bulkPut(data);
          }
        }
      }
    } catch (error: any) {
      console.error("Erro ao carregar espaços do parque:", error);
    }
  }

  async function carregarImagensEspacos(
    espacosData: EspacoParqueDB[],
    carregarRemotas = true
  ) {
    const imagemIds = Array.from(
      new Set(
        espacosData
          .map((espaco) => espaco.imagem_id)
          .filter((id): id is number => id !== null && id !== undefined)
      )
    );
    const imagensLocais = imagemIds.length > 0
      ? await db.imagens.bulkGet(imagemIds)
      : [];
    const urlsPorImagem = new Map<number, string>();

    for (const imagem of imagensLocais) {
      if (!imagem) continue;

      if (imagem.arquivo instanceof Blob && imagem.arquivo.size > 0) {
        let url = imagemBlobUrlsRef.current.get(imagem.id);
        if (!url) {
          url = URL.createObjectURL(imagem.arquivo);
          imagemBlobUrlsRef.current.set(imagem.id, url);
        }
        urlsPorImagem.set(imagem.id, url);
      } else if (imagem.url_local) {
        urlsPorImagem.set(imagem.id, imagem.url_local);
      } else if (imagem.caminho_arquivo) {
        urlsPorImagem.set(imagem.id, obterUrlImagem(imagem.caminho_arquivo));
      }
    }

    if (carregarRemotas && navigator.onLine && imagemIds.length > 0) {
      const { data, error } = await supabase
        .from("imagens")
        .select("id, caminho_arquivo")
        .in("id", imagemIds);

      if (error) throw error;

      for (const imagem of data || []) {
        if (!urlsPorImagem.has(imagem.id)) {
          urlsPorImagem.set(imagem.id, obterUrlImagem(imagem.caminho_arquivo));
        }
      }
    }

    const urlsPorEspaco: Record<number, string> = {};
    for (const espaco of espacosData) {
      const url = espaco.caminho_imagem_local ||
        (espaco.imagem_id ? urlsPorImagem.get(espaco.imagem_id) : undefined);
      if (url) urlsPorEspaco[espaco.id] = url;
    }

    setImagensEspacos((anteriores) => {
      const atualizadas = { ...anteriores };
      for (const espaco of espacosData) {
        delete atualizadas[espaco.id];
      }
      return { ...atualizadas, ...urlsPorEspaco };
    });
  }

  async function carregarImagensGaleria() {
    try {
      // 1. Dexie local
      if (db.imagens) {
        const imagensLocais = await db.imagens.toArray();
        const galeriaLocal = imagensLocais.filter((img) =>
          img.caminho_arquivo?.startsWith("galeria/") || img.caminho_arquivo?.startsWith("data:")
        );
        if (galeriaLocal.length > 0) {
          setImagensGaleria(galeriaLocal);
        }
      }

      // 2. Supabase
      if (navigator.onLine) {
        const { data, error } = await supabase
          .from("imagens")
          .select("id, caminho_arquivo, legenda")
          .like("caminho_arquivo", "galeria/%");

        if (!error && data) {
          setImagensGaleria(data || []);
          if (db.imagens) {
            for (const img of data || []) {
              await db.imagens.put(img);
            }
          }
        }
      }
    } catch (error: any) {
      console.error("Erro ao carregar galeria:", error);
    }
  }

  async function carregarBannerInicio() {
    try {
      if (db.imagens) {
        const imagensLocais = await db.imagens
          .filter((imagem) =>
            imagem.caminho_arquivo?.startsWith("inicio/") ||
            imagem.legenda === "Banner da página inicial"
          )
          .toArray();

        if (imagensLocais.length > 0) {
          const banner = imagensLocais[0] as ImagemGaleriaDB;
          setBannerInicio(banner);
          setPreviewBannerInicio(obterUrlImagem(banner.caminho_arquivo));
        }
      }

      if (navigator.onLine) {
        const banners = await getLike<ImagemGaleriaDB>(
          "imagens",
          "caminho_arquivo",
          "inicio/%",
          "id, caminho_arquivo, legenda",
          "id",
          false
        );
        const banner = banners[0];

        if (banner) {
          setBannerInicio(banner);
          setPreviewBannerInicio(obterUrlImagem(banner.caminho_arquivo));
          await db.imagens.put({
            id: banner.id,
            caminho_arquivo: banner.caminho_arquivo,
            legenda: banner.legenda ?? undefined,
          });
        }
      }
    } catch (error) {
      console.error("Erro ao carregar banner da página inicial:", error);
    }
  }

  function selecionarArquivoBanner(arquivo: File) {
    const reader = new FileReader();
    reader.onload = () => {
      setCropBannerSrc(reader.result as string);
      setCropBannerAberto(true);
    };
    reader.readAsDataURL(arquivo);
  }

  function concluirRecorteBanner(croppedBlob: Blob) {
    setCropBannerAberto(false);
    setCropBannerSrc(null);
    setNovoBannerInicio(croppedBlob);
    setPreviewBannerInicio(URL.createObjectURL(croppedBlob));
    setModoPreviewBanner("Depois");
  }

  async function salvarBannerInicioPendente() {
    if (!novoBannerInicio) return;

    if (!navigator.onLine) {
      const base64 = await converterArquivoParaBase64(novoBannerInicio);
      const bannerOffline: ImagemGaleriaDB = {
        id: Date.now(),
        caminho_arquivo: base64,
        legenda: "Banner da página inicial",
      };

      if (bannerInicio) await db.imagens.delete(bannerInicio.id);
      await db.imagens.put({
        ...bannerOffline,
        legenda: bannerOffline.legenda ?? undefined,
      });
      setBannerInicio(bannerOffline);
      setPreviewBannerInicio(base64);
      setNovoBannerInicio(null);
      return;
    }

    const caminho = `inicio/banner-${crypto.randomUUID()}.webp`;

    await uploadFile(novoBannerInicio, caminho);
    const banner = await createRecord<ImagemGaleriaDB>("imagens", {
      trilha_id: null,
      ponto_interesse_id: null,
      caminho_arquivo: caminho,
      legenda: "Banner da página inicial",
    });

    if (!banner) throw new Error("Não foi possível cadastrar o banner.");

    if (bannerInicio && !bannerInicio.caminho_arquivo.startsWith("data:")) {
      await deleteFiles([bannerInicio.caminho_arquivo]);
      await deleteWhere("imagens", "id", bannerInicio.id);
      await db.imagens.delete(bannerInicio.id);
    } else if (bannerInicio) {
      await db.imagens.delete(bannerInicio.id);
    }

    await db.imagens.put({
      id: banner.id,
      caminho_arquivo: banner.caminho_arquivo,
      legenda: banner.legenda ?? undefined,
    });
    setBannerInicio(banner);
    setPreviewBannerInicio(obterUrlImagem(banner.caminho_arquivo));
    setNovoBannerInicio(null);
  }

  async function removerBannerInicio() {
    if (!bannerInicio) return;
    if (!window.confirm("Deseja remover o banner da página inicial?")) return;

    setSalvandoBannerInicio(true);
    try {
      await db.imagens.delete(bannerInicio.id);

      if (navigator.onLine && !bannerInicio.caminho_arquivo.startsWith("data:")) {
        await deleteFiles([bannerInicio.caminho_arquivo]);
        await deleteWhere("imagens", "id", bannerInicio.id);
      }

      setBannerInicio(null);
      setNovoBannerInicio(null);
      setPreviewBannerInicio(null);
      alert("Banner removido. A imagem padrão será exibida.");
    } catch (error: any) {
      console.error("Erro ao remover banner da página inicial:", error);
      alert(`Não foi possível remover o banner.\n\n${error?.message || error}`);
    } finally {
      setSalvandoBannerInicio(false);
    }
  }

  // --- IMAGENS SUPABASE STORAGE ---
  async function enviarImagem(caminho: string, arquivo: Blob) {
    const { error } = await supabase.storage
      .from("imagens")
      .upload(caminho, arquivo, { cacheControl: "3600", upsert: false });

    if (error) throw error;
  }

  async function cadastrarImagem(caminho: string, legenda: string) {
    const { data, error } = await supabase
      .from("imagens")
      .insert({
        trilha_id: null,
        ponto_interesse_id: null,
        caminho_arquivo: caminho,
        legenda: legenda.trim() || null,
      })
      .select("id, caminho_arquivo, legenda")
      .single();

    if (error) throw error;
    return data as ImagemGaleriaDB;
  }

  async function excluirImagem(imagem: ImagemGaleriaDB) {
    if (!imagem.caminho_arquivo.startsWith("data:")) {
      await supabase.storage.from("imagens").remove([imagem.caminho_arquivo]);
    }
    const { error: dbError } = await supabase
      .from("imagens")
      .delete()
      .eq("id", imagem.id);

    if (dbError) throw dbError;
  }

  // --- GALERIA ACTIONS ---
  async function adicionarImagemGaleria() {
    if (!novaImagemGaleria) {
      alert("Selecione uma imagem para a galeria.");
      return;
    }

    setSalvandoGaleria(true);
    const extensao = obterExtensao(novaImagemGaleria);
    const caminho = `galeria/${crypto.randomUUID()}.${extensao}`;

    try {
      if (navigator.onLine) {
        await enviarImagem(caminho, novaImagemGaleria);
        const imagem = await cadastrarImagem(caminho, legendaGaleria);

        setImagensGaleria((prev) => [...prev, imagem]);
        if (db.imagens) {
          await db.imagens.put({
            ...imagem,
            legenda: imagem.legenda ?? undefined,
          });
        } alert("Imagem adicionada à galeria com sucesso!");
      } else {
        // Fallback offline: salva em base64 localmente no Dexie
        const base64 = await converterArquivoParaBase64(novaImagemGaleria);
        const imagemOffline: ImagemGaleriaDB = {
          id: Date.now(),
          caminho_arquivo: base64,
          legenda: legendaGaleria.trim() || null,
        };

        setImagensGaleria((prev) => [...prev, imagemOffline]);
        if (db.imagens) {
          await db.imagens.put({
            ...imagemOffline,
            legenda: imagemOffline.legenda ?? undefined,
          });
        } alert("Imagem adicionada localmente! Ela será sincronizada quando houver conexão.");
      }

      setNovaImagemGaleria(null);
      setLegendaGaleria("");
      const input = document.getElementById("imagemGaleria") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (error: any) {
      console.error("Erro ao adicionar imagem da galeria:", error);
      alert(`Não foi possível adicionar a imagem.\n\n${error?.message || error}`);
    } finally {
      setSalvandoGaleria(false);
    }
  }

  async function removerImagemGaleria(imagem: ImagemGaleriaDB) {
    if (!window.confirm(`Deseja realmente remover a imagem "${imagem.legenda || "sem legenda"}"?`)) {
      return;
    }

    setRemovendoImagemGaleria(imagem.id);

    try {
      if (db.imagens) await db.imagens.delete(imagem.id);
      setImagensGaleria((prev) => prev.filter((item) => item.id !== imagem.id));

      if (navigator.onLine) {
        await excluirImagem(imagem);
      }

      alert("Imagem removida da galeria com sucesso!");
    } catch (error: any) {
      console.error("Erro ao remover imagem da galeria:", error);
      alert(`Não foi possível remover a imagem.\n\n${error?.message || error}`);
    } finally {
      setRemovendoImagemGaleria(null);
    }
  }

  // --- ESPAÇOS ACTIONS ---
  function abrirEdicaoEspaco(espaco: EspacoParqueDB) {
    setEditandoEspaco(espaco);
    setImagemEdicao(null);
  }

  function selecionarImagemEdicao(files: File[]) {
    setImagemEdicao(files[0] || null);
  }

  async function salvarEdicaoEspaco() {
    if (!editandoEspaco) return;
    if (!editandoEspaco.titulo.trim()) return alert("Informe o título do espaço.");
    if (!editandoEspaco.descricao.trim()) return alert("Informe a descrição do espaço.");

    setSalvandoEspaco(true);

    try {
      let novaImagemId = editandoEspaco.imagem_id;
      let caminhoLocal: string | undefined = editandoEspaco.caminho_imagem_local;
      let novaImagemUrl: string | undefined;

      if (imagemEdicao) {
        if (navigator.onLine) {
          const nomeArquivo = `${crypto.randomUUID()}.${obterExtensao(imagemEdicao)}`;
          const novoCaminhoArquivo = `areas/${nomeArquivo}`;
          await enviarImagem(novoCaminhoArquivo, imagemEdicao);
          const novaImagem = await cadastrarImagem(novoCaminhoArquivo, editandoEspaco.titulo);
          novaImagemId = novaImagem.id;
          novaImagemUrl = obterUrlImagem(novaImagem.caminho_arquivo);
          caminhoLocal = undefined;
        } else {
          caminhoLocal = await converterArquivoParaBase64(imagemEdicao);
        }
      }

      const dadosAtualizados: EspacoParqueDB = {
        ...editandoEspaco,
        titulo: editandoEspaco.titulo.trim(),
        descricao: editandoEspaco.descricao.trim(),
        imagem_id: novaImagemId,
        caminho_imagem_local: caminhoLocal,
        updated_at: new Date().toISOString(),
      };

      // Atualiza localmente
      if (db.espacos_parque) await db.espacos_parque.put(dadosAtualizados);
      setEspacos((prev) => prev.map((e) => (e.id === dadosAtualizados.id ? dadosAtualizados : e)));
      if (caminhoLocal || novaImagemUrl) {
        setImagensEspacos((prev) => ({
          ...prev,
          [dadosAtualizados.id]: caminhoLocal || novaImagemUrl || "",
        }));
      }

      // Atualiza Supabase se online
      if (navigator.onLine) {
        const { error } = await supabase.from("espacos_parque").update({
          titulo: dadosAtualizados.titulo,
          descricao: dadosAtualizados.descricao,
          imagem_id: dadosAtualizados.imagem_id,
          updated_at: dadosAtualizados.updated_at,
        }).eq("id", editandoEspaco.id);
        if (error) throw error;
      }

      setEditandoEspaco(null);
      setImagemEdicao(null);
      alert("Espaço atualizado com sucesso!");
    } catch (error: any) {
      console.error("Erro ao editar espaço:", error);
      alert(`Não foi possível editar o espaço.\n\n${error?.message || error}`);
    } finally {
      setSalvandoEspaco(false);
    }
  }

  async function removerEspaco(espaco: EspacoParqueDB) {
    if (!window.confirm(`Deseja realmente remover o espaço "${espaco.titulo}"?`)) return;

    setRemovendoEspaco(espaco.id);

    try {
      if (db.espacos_parque) await db.espacos_parque.delete(espaco.id);
      setEspacos((prev) => prev.filter((item) => item.id !== espaco.id));

      if (navigator.onLine) {
        await supabase.from("espacos_parque").delete().eq("id", espaco.id);
        if (espaco.imagem_id) {
          await supabase.from("imagens").delete().eq("id", espaco.imagem_id);
        }
      }

      alert("Espaço removido com sucesso!");
    } catch (error: any) {
      console.error("Erro ao remover espaço:", error);
      alert(`Não foi possível remover o espaço.\n\n${error?.message || error}`);
    } finally {
      setRemovendoEspaco(null);
    }
  }

  async function reordenarEspacos(idArrastado: number, idDestino: number) {
    if (idArrastado === idDestino || salvandoOrdemEspacos) return;
    if (!navigator.onLine) {
      alert("Conecte-se à internet para salvar a nova ordem dos espaços.");
      return;
    }

    const atualizados = [...espacos];
    const indiceOrigem = atualizados.findIndex((espaco) => espaco.id === idArrastado);
    const indiceDestino = atualizados.findIndex((espaco) => espaco.id === idDestino);
    if (indiceOrigem < 0 || indiceDestino < 0) return;

    const [movido] = atualizados.splice(indiceOrigem, 1);
    atualizados.splice(indiceDestino, 0, movido);
    const espacosOrdenados = atualizados.map((espaco, indice) => ({
      ...espaco,
      ordem: indice + 1,
    }));

    setSalvandoOrdemEspacos(true);
    setEspacos(espacosOrdenados);
    try {
      const resultados = await Promise.all(
        espacosOrdenados.map(({ id, ordem }) =>
          supabase.from("espacos_parque").update({ ordem }).eq("id", id)
        )
      );
      const erro = resultados.find((resultado) => resultado.error)?.error;
      if (erro) throw erro;

      if (db.espacos_parque) await db.espacos_parque.bulkPut(espacosOrdenados);
    } catch (error: unknown) {
      console.error("Erro ao reordenar espaços do parque:", error);
      await carregarEspacos();
      const mensagem = error instanceof Error ? error.message : String(error);
      alert(`Não foi possível salvar a nova ordem dos espaços.\n\n${mensagem}`);
    } finally {
      setSalvandoOrdemEspacos(false);
    }
  }

  function iniciarArrasteEspaco(event: React.DragEvent<HTMLButtonElement>, id: number) {
    if (salvandoOrdemEspacos) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData("text/plain", String(id));
    event.dataTransfer.effectAllowed = "move";
    const card = event.currentTarget.closest<HTMLElement>(".espacoAdminCard");
    if (card) {
      const bounds = card.getBoundingClientRect();
      event.dataTransfer.setDragImage(card, bounds.width / 2, bounds.height / 2);
    }
    setArrastandoEspacoId(id);
  }

  function finalizarArrasteEspaco(event: React.DragEvent<HTMLElement>, idDestino: number) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const idArrastado = Number(event.dataTransfer.getData("text/plain"));
    setArrastandoEspacoId(null);
    setAlvoArrasteEspacoId(null);
    if (Number.isFinite(idArrastado)) {
      void reordenarEspacos(idArrastado, idDestino);
    }
  }

  function moverEspacoPorTeclado(id: number, deslocamento: number) {
    const indice = espacos.findIndex((espaco) => espaco.id === id);
    const espacoAlvo = espacos[indice + deslocamento];
    if (espacoAlvo) void reordenarEspacos(id, espacoAlvo.id);
  }

  function atualizarNovoEspaco(campo: "titulo" | "descricao", valor: string) {
    setNovoEspaco((prev) => ({ ...prev, [campo]: valor }));
  }

  function selecionarImagemEspaco(files: File[]) {
    setNovoEspaco((prev) => ({ ...prev, imagem: files[0] || null }));
  }

  async function adicionarEspaco() {
    if (!novoEspaco.titulo.trim()) return alert("Informe o título do espaço.");
    if (!novoEspaco.descricao.trim()) return alert("Informe a descrição do espaço.");
    if (!novoEspaco.imagem) return alert("Selecione uma imagem para o espaço.");

    setSalvandoEspaco(true);

    try {
      const maiorOrdem = espacos.length > 0 ? Math.max(...espacos.map((e) => e.ordem || 0)) : 0;
      const novaOrdem = maiorOrdem + 1;
      const idTemp = Date.now();

      let imagemId: number | null = null;
      let caminhoLocal: string | undefined = undefined;

      if (navigator.onLine) {
        const nomeArquivo = `${crypto.randomUUID()}.${obterExtensao(novoEspaco.imagem)}`;
        const caminhoArquivo = `areas/${nomeArquivo}`;

        await enviarImagem(caminhoArquivo, novoEspaco.imagem);
        const imagemData = await cadastrarImagem(caminhoArquivo, novoEspaco.titulo);
        imagemId = imagemData.id;

        const { data: espacoData, error } = await supabase
          .from("espacos_parque")
          .insert({
            titulo: novoEspaco.titulo.trim(),
            descricao: novoEspaco.descricao.trim(),
            imagem_id: imagemId,
            ordem: novaOrdem,
          })
          .select()
          .single();

        if (error) throw error;

        if (db.espacos_parque) await db.espacos_parque.put(espacoData);
        setEspacos((prev) => [...prev, espacoData].sort((a, b) => a.ordem - b.ordem));
        setImagensEspacos((prev) => ({
          ...prev,
          [espacoData.id]: obterUrlImagem(imagemData.caminho_arquivo),
        }));
      } else {
        caminhoLocal = await converterArquivoParaBase64(novoEspaco.imagem);
        const espacoOffline: EspacoParqueDB = {
          id: idTemp,
          titulo: novoEspaco.titulo.trim(),
          descricao: novoEspaco.descricao.trim(),
          imagem_id: null,
          caminho_imagem_local: caminhoLocal,
          ordem: novaOrdem,
        };

        if (db.espacos_parque) await db.espacos_parque.put(espacoOffline);
        setEspacos((prev) => [...prev, espacoOffline].sort((a, b) => a.ordem - b.ordem));
        setImagensEspacos((prev) => ({
          ...prev,
          [espacoOffline.id]: espacoOffline.caminho_imagem_local || imgNotFound,
        }));
        alert("Espaço salvo localmente! Será sincronizado quando houver conexão.");
      }

      setNovoEspaco({ titulo: "", descricao: "", imagem: null });
      setAdicionandoEspaco(false);
      alert("Espaço adicionado com sucesso!");
    } catch (error: any) {
      console.error("Erro ao adicionar espaço:", error);
      alert(`Não foi possível adicionar o espaço.\n\n${error?.message || error}`);
    } finally {
      setSalvandoEspaco(false);
    }
  }

  // --- FORM SOBRE ACTIONS ---
  function atualizarCampo(campo: keyof SobreDB, valor: string) {
    setSobre((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  }

  async function handleSubmitBannerInicio(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sobre) return;
    if (!textoBannerInicio.trim()) {
      alert("Informe o texto do banner da página inicial.");
      return;
    }

    const imagemBannerPendente = Boolean(novoBannerInicio);
    let textoSalvoLocalmente = false;
    let imagemBannerSalva = !imagemBannerPendente;
    setSalvandoBannerInicio(true);

    const descricaoBannerAtualizada = textoBannerInicio.trim();
    const updatedAt = new Date().toISOString();

    try {
      const sobreLocal = db.sobre ? await db.sobre.get(sobre.id) : undefined;
      const dadosAtualizados: SobreDB = {
        ...(sobreLocal || sobre),
        descricao_banner_inicio: descricaoBannerAtualizada,
        updated_at: updatedAt,
      };

      if (db.sobre) {
        await db.sobre.put(dadosAtualizados);
        textoSalvoLocalmente = true;
      }
      setSobre((prev) =>
        prev
          ? {
              ...prev,
              descricao_banner_inicio: descricaoBannerAtualizada,
              updated_at: updatedAt,
            }
          : prev
      );
      setTextoBannerInicio(descricaoBannerAtualizada);

      if (imagemBannerPendente) {
        await salvarBannerInicioPendente();
        imagemBannerSalva = true;
      }

      if (navigator.onLine) {
        const { data, error } = await supabase
          .from("sobre")
          .update({
            descricao_banner_inicio: descricaoBannerAtualizada,
            updated_at: updatedAt,
          })
          .eq("id", sobre.id)
          .select()
          .single();

        if (error) throw error;
        if (data) {
          const bannerAtualizado = data as SobreDB;
          setSobre((prev) =>
            prev
              ? {
                  ...prev,
                  descricao_banner_inicio: bannerAtualizado.descricao_banner_inicio,
                  updated_at: bannerAtualizado.updated_at,
                }
              : bannerAtualizado
          );
          setTextoBannerInicio(bannerAtualizado.descricao_banner_inicio || "");
          if (db.sobre) {
            const sobreLocalAtual = await db.sobre.get(sobre.id);
            if (sobreLocalAtual) {
              await db.sobre.put({
                ...sobreLocalAtual,
                descricao_banner_inicio: bannerAtualizado.descricao_banner_inicio,
                updated_at: bannerAtualizado.updated_at,
              });
            }
          }
        }
        alert("Banner da página inicial atualizado com sucesso!");
      } else {
        alert(
          imagemBannerPendente
            ? "Texto e imagem do banner salvos localmente."
            : "Texto do banner salvo localmente."
        );
      }
    } catch (error: any) {
      if (!textoSalvoLocalmente) {
        console.error("Erro ao salvar o banner da página inicial:", error);
        alert(`Não foi possível salvar o banner.\n\n${error?.message || error}`);
      } else if (isNetworkError(error)) {
        alert(
          imagemBannerPendente && !imagemBannerSalva
            ? "O texto foi salvo localmente, mas a imagem do banner não foi salva. Tente novamente."
            : "As alterações do banner foram salvas localmente."
        );
      } else {
        console.error("Erro ao atualizar o banner da página inicial:", error);
        alert(
          `O banner foi salvo localmente, mas não foi possível atualizá-lo no servidor.\n\n${error?.message || error}`
        );
      }
    } finally {
      setSalvandoBannerInicio(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sobre) return;
    setSalvando(true);

    const dadosAtualizados: SobreDB = {
      ...sobre,
      updated_at: new Date().toISOString(),
    };

    try {
      // 1. Salva localmente primeiro (Offline-first)
      if (db.sobre) {
        await db.sobre.put(dadosAtualizados);
      }
      setSobre(dadosAtualizados);

      // 2. Tenta atualizar no Supabase se houver rede
      if (navigator.onLine) {
        const { data, error } = await supabase
          .from("sobre")
          .update({
            descricao: sobre.descricao,
            area: sobre.area,
            acessibilidade_titulo: sobre.acessibilidade_titulo,
            acessibilidade_descricao: sobre.acessibilidade_descricao,
            visitas_grupo_titulo: sobre.visitas_grupo_titulo,
            visitas_grupo_descricao: sobre.visitas_grupo_descricao,
            horario_titulo: sobre.horario_titulo,
            horario_descricao: sobre.horario_descricao,
            endereco_titulo: sobre.endereco_titulo,
            endereco_descricao: sobre.endereco_descricao,
            email_agendamento: sobre.email_agendamento,
            link_mapa: sobre.link_mapa,
            updated_at: dadosAtualizados.updated_at,
          })
          .eq("id", sobre.id)
          .select()
          .single();

        if (error) throw error;
        if (data) {
          setSobre(data as SobreDB);
          if (db.sobre) await db.sobre.put(data as SobreDB);
        }
        alert("Informações do parque atualizadas com sucesso!");
      } else {
        alert("Informações salvas localmente.");
      }
    } catch (error: any) {
      if (isNetworkError(error)) {
        alert("As alterações foram salvas localmente.");
      } else {
        console.error("Erro ao atualizar informações do parque:", error);
        alert(`Erro ao salvar as informações:\n\n${error?.message || error}`);
      }
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <ProtectedRoute>
        <div className="paddingHeader"></div>
        <section className="conteudo vertical gap15">
          <h1>Editar informações do parque</h1>
          <div className="card">
            <p>Carregando informações...</p>
          </div>
        </section>
      </ProtectedRoute>
    );
  }

  if (!sobre) {
    return (
      <ProtectedRoute>
        <div className="paddingHeader"></div>
        <section className="conteudo vertical gap15">
          <SimpleButton path="/admin" type="back" icon="setaBack">
            Voltar
          </SimpleButton>
          <h1>Editar informações do parque</h1>
          <div className="card vertical gap5">
            <p>Nenhuma informação do parque foi cadastrada ainda.</p>
          </div>
        </section>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="paddingHeader"></div>

      <section className="conteudo vertical gap15 desktopWrap1-2">
        <div className="vertical gap15">
          <SimpleButton path="/admin" type="back" icon="setaBack">
            Voltar
          </SimpleButton>
          <div className="card vertical gap5 adminCard" id="adminSobreCard">
            <h1>Sobre o Parque</h1>
            <p>
              Atualize as informações do parque, garantindo que os visitantes
              tenham acesso a conteúdos claros e relevantes sobre a plataforma.
            </p>
          </div>
        </div>

        <div className="vertical gap15">
          <form className="vertical gap15" onSubmit={handleSubmitBannerInicio}>
            <div className="card vertical gap15">
              <h2>Banner da página inicial</h2>
              <p>Imagem grande exibida no topo da página inicial.</p>

              <div className="uploadPreview bannerInicioPreview">
                <img
                  src={previewBannerInicio || bannerInicioPadrao}
                  alt="Imagem atual do banner da página inicial"
                />
              </div>

              <div className="vertical gap5">
                <label htmlFor="descricaoBannerInicio">Texto do banner:</label>
                <AutoResizeTextarea
                  id="descricaoBannerInicio"
                  value={textoBannerInicio}
                  onChange={(event) => setTextoBannerInicio(event.target.value)}
                  disabled={salvando || salvandoBannerInicio}
                  required
                />
              </div>

              <button
                type="button"
                onClick={() => setPreviewBannerAberto(true)}
                className="btn-light"
                disabled={salvando || salvandoBannerInicio}
              >
                Pré-visualizar página inicial
              </button>

              <div className="vertical gap5">
                <label htmlFor="bannerInicio">Selecionar imagem:</label>
                <ImageDropzone
                  id="bannerInicio"
                  label="Arraste o novo banner aqui ou clique para selecionar"
                  disabled={salvando || salvandoBannerInicio}
                  onFiles={(files) => {
                    if (files[0]) selecionarArquivoBanner(files[0]);
                  }}
                />
              </div>

              {bannerInicio && (
                <button
                  type="button"
                  onClick={removerBannerInicio}
                  disabled={salvando || salvandoBannerInicio}
                  className="btnDanger"
                >
                  {salvandoBannerInicio ? "Removendo..." : "Remover banner"}
                </button>
              )}

              <button
                type="submit"
                disabled={salvando || salvandoBannerInicio}
                className="btnPrimary"
              >
                {salvandoBannerInicio ? "Salvando..." : "Salvar banner"}
              </button>
            </div>
          </form>

          <form className="vertical gap15" onSubmit={handleSubmit}>
          <div className="card vertical gap30">
          {/* Informações Gerais */}
          <div className="vertical gap15">
            <h2>Informações gerais</h2>
            <div className="vertical gap5">
              <label>Descrição do parque:</label>
              <AutoResizeTextarea
                value={sobre.descricao}
                onChange={(e) => atualizarCampo("descricao", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
                required
              />
            </div>
            <div className="vertical gap5">
              <label>Área do parque:</label>
              <input
                type="text"
                value={sobre.area || ""}
                onChange={(e) => atualizarCampo("area", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
          </div>

          <div className="linhaHorizontalDark"></div>

          {/* Galeria */}
          <div className="vertical gap15" id="secaoGaleriaSobre">
            <h2>Galeria</h2>
            <div className="vertical desktopWrap gap30">
              <div className="vertical gap15" id="sobreAdminGaleriaLeft">
                <h4>Adicionar imagem</h4>
                <div className="vertical gap5">
                  <label htmlFor="imagemGaleria">Imagem:</label>
                  <ImageDropzone
                    id="imagemGaleria"
                    label="Arraste uma imagem da galeria aqui ou clique para selecionar"
                    disabled={salvandoGaleria}
                    onFiles={(files) => setNovaImagemGaleria(files[0] || null)}
                  />
                  {novaImagemGaleria && (
                    <p>
                      Imagem selecionada: <strong>{novaImagemGaleria.name}</strong>
                    </p>
                  )}
                </div>
                <div className="vertical gap5">
                  <label htmlFor="legendaGaleria">Legenda:</label>
                  <input
                    id="legendaGaleria"
                    type="text"
                    value={legendaGaleria}
                    onChange={(e) => setLegendaGaleria(e.target.value)}
                    placeholder="Ex.: Sede administrativa"
                    disabled={salvandoGaleria}
                  />
                </div>
                <button
                  type="button"
                  onClick={adicionarImagemGaleria}
                  disabled={salvandoGaleria}
                >
                  {salvandoGaleria ? "Adicionando..." : "Adicionar imagem"}
                </button>
              </div>

              <div className="vertical gap5">
                <h4>Imagens cadastradas:</h4>
                {imagensGaleria.length > 0 ? (
                  <NativeCarousel
                    items={imagensGaleria.map((imagem) => {
                      const src = obterUrlImagem(imagem.caminho_arquivo);
                      return (
                        <div key={imagem.id} className="cardGaleriaItem vertical gap10">
                          <img src={src} alt={imagem.legenda || "Imagem da galeria"} />
                          <p>{imagem.legenda || "Sem legenda"}</p>
                          <button
                            type="button"
                            onClick={() => removerImagemGaleria(imagem)}
                            disabled={removendoImagemGaleria === imagem.id}
                            className="btnDanger"
                          >
                            {removendoImagemGaleria === imagem.id ? "Removendo..." : "Excluir"}
                          </button>
                        </div>
                      );
                    })}
                  />
                ) : (
                  <p>Nenhuma imagem cadastrada na galeria.</p>
                )}
              </div>
            </div>
          </div>

          <div className="linhaHorizontalDark"></div>

          {/* Espaços do Parque */}
          <div className="vertical gap15">
            <div className="horizontal spaceBetween alignCenter">
              <h2>Espaços do Parque</h2>
              <button
                type="button"
                onClick={() => setAdicionandoEspaco(true)}
                disabled={salvandoEspaco}
              >
                + Adicionar Espaço
              </button>
            </div>

            {espacos.length > 0 ? (
              <div className="vertical gap10">
                <p>Arraste os cartões para alterar a ordem. Se preferir, use as setas.</p>
                <div
                  className="espacosAdminCarousel"
                  aria-label="Espaços do parque; arraste para reordenar"
                >
                  {espacos.map((espaco, indice) => (
                    <motion.article
                      key={espaco.id}
                      layout="position"
                      animate={
                        arrastandoEspacoId === espaco.id
                          ? { scale: 1.04, rotate: 1.5, y: -8, opacity: 0.92 }
                          : { scale: 1, rotate: 0, y: 0, opacity: 1 }
                      }
                      whileHover={
                        arrastandoEspacoId === espaco.id
                          ? undefined
                          : { scale: 1.015, y: -3 }
                      }
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className={`espacoCard espacoAdminCard${arrastandoEspacoId === espaco.id ? " isDragging" : ""}${alvoArrasteEspacoId === espaco.id ? " isDragTarget" : ""}`}
                      onDragEnter={(event) => {
                        event.preventDefault();
                        if (arrastandoEspacoId !== null) setAlvoArrasteEspacoId(espaco.id);
                      }}
                      onDragLeave={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                          setAlvoArrasteEspacoId(null);
                        }
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                        if (arrastandoEspacoId !== null) setAlvoArrasteEspacoId(espaco.id);
                      }}
                      onDrop={(event) => {
                        setAlvoArrasteEspacoId(null);
                        finalizarArrasteEspaco(event, espaco.id);
                      }}
                    >
                      <button
                        type="button"
                        className="espacoAdminDragHandle"
                        draggable={!salvandoOrdemEspacos}
                        onDragStart={(event) => iniciarArrasteEspaco(event, espaco.id)}
                        onDragEnd={() => {
                          setArrastandoEspacoId(null);
                          setAlvoArrasteEspacoId(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                            event.preventDefault();
                            moverEspacoPorTeclado(
                              espaco.id,
                              event.key === "ArrowLeft" ? -1 : 1
                            );
                          }
                        }}
                        disabled={salvandoOrdemEspacos}
                        aria-label={`Arrastar ${espaco.titulo} para reordenar. Use as setas esquerda e direita para mover.`}
                        title="Arraste para reordenar; as setas do teclado também movem o cartão"
                      >
                        ⠿ Arrastar
                      </button>
                      <div className="fade vertical gap10 espacoAdminFade">
                        <h3>{espaco.titulo}</h3>
                        <p>{espaco.descricao}</p>
                        <div className="espacoAdminCardActions">
                          <div className="espacoAdminMoveButtons">
                            <button
                              type="button"
                              onClick={() => moverEspacoPorTeclado(espaco.id, -1)}
                              disabled={indice === 0 || salvandoOrdemEspacos}
                              aria-label={`Mover ${espaco.titulo} para a esquerda`}
                            >
                              ←
                            </button>
                            <button
                              type="button"
                              onClick={() => moverEspacoPorTeclado(espaco.id, 1)}
                              disabled={indice === espacos.length - 1 || salvandoOrdemEspacos}
                              aria-label={`Mover ${espaco.titulo} para a direita`}
                            >
                              →
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => abrirEdicaoEspaco(espaco)}
                            disabled={salvandoEspaco || salvandoOrdemEspacos}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => removerEspaco(espaco)}
                            disabled={
                              removendoEspaco === espaco.id ||
                              salvandoEspaco ||
                              salvandoOrdemEspacos
                            }
                            className="btnDanger"
                          >
                            {removendoEspaco === espaco.id ? "Removendo..." : "Excluir"}
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            ) : (
              <p>Nenhum espaço cadastrado ainda.</p>
            )
            }
          </div>

          <div className="linhaHorizontalDark"></div>

          {/* Acessibilidade */}
          <div className="vertical gap15">
            <h2>Acessibilidade</h2>
            <div className="vertical gap5">
              <label>Título:</label>
              <input
                type="text"
                value={sobre.acessibilidade_titulo || ""}
                onChange={(e) => atualizarCampo("acessibilidade_titulo", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>Descrição:</label>
              <AutoResizeTextarea
                value={sobre.acessibilidade_descricao || ""}
                onChange={(e) => atualizarCampo("acessibilidade_descricao", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
          </div>

          <div className="linhaHorizontalDark"></div>

          {/* Visitas em Grupo */}
          <div className="vertical gap15">
            <h2>Visitas em Grupo</h2>
            <div className="vertical gap5">
              <label>Título:</label>
              <input
                type="text"
                value={sobre.visitas_grupo_titulo || ""}
                onChange={(e) => atualizarCampo("visitas_grupo_titulo", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>Descrição:</label>
              <AutoResizeTextarea
                value={sobre.visitas_grupo_descricao || ""}
                onChange={(e) => atualizarCampo("visitas_grupo_descricao", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
          </div>

          <div className="linhaHorizontalDark"></div>

          {/* Horários e Endereço */}
          <div className="vertical gap15">
            <h2>Horário de Funcionamento e Localização</h2>
            <div className="vertical gap5">
              <label>Título do Horário:</label>
              <input
                type="text"
                value={sobre.horario_titulo || ""}
                onChange={(e) => atualizarCampo("horario_titulo", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>Descrição do Horário:</label>
              <AutoResizeTextarea
                value={sobre.horario_descricao || ""}
                onChange={(e) => atualizarCampo("horario_descricao", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>Título do Endereço:</label>
              <input
                type="text"
                value={sobre.endereco_titulo || ""}
                onChange={(e) => atualizarCampo("endereco_titulo", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>Descrição do Endereço:</label>
              <AutoResizeTextarea
                value={sobre.endereco_descricao || ""}
                onChange={(e) => atualizarCampo("endereco_descricao", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>E-mail para Agendamentos:</label>
              <input
                type="email"
                value={sobre.email_agendamento || ""}
                onChange={(e) => atualizarCampo("email_agendamento", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
            <div className="vertical gap5">
              <label>Link do Mapa (Google Maps):</label>
              <input
                type="text"
                value={sobre.link_mapa || ""}
                onChange={(e) => atualizarCampo("link_mapa", e.target.value)}
                disabled={salvando || salvandoBannerInicio}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={salvando || salvandoBannerInicio}
            className="btnPrimary"
          >
            {salvando ? "Salvando..." : "Salvar Alterações"}
          </button>
          </div>
          </form>
        </div>
      </section>

      {/* MODAL ADICIONAR ESPAÇO */}
      {adicionandoEspaco &&
        createPortal(
          <div
            className="modalOverlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !salvandoEspaco) {
                setAdicionandoEspaco(false);
              }
            }}
          >
            <div
              className="modalCard vertical gap15"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adicionarEspacoTitulo"
            >
              <h3 id="adicionarEspacoTitulo">Adicionar Novo Espaço</h3>
              <div className="vertical gap5">
                <label>Título:</label>
                <input
                  type="text"
                  autoFocus
                  value={novoEspaco.titulo}
                  onChange={(e) => atualizarNovoEspaco("titulo", e.target.value)}
                  disabled={salvandoEspaco}
                />
              </div>
              <div className="vertical gap5">
                <label>Descrição:</label>
                <AutoResizeTextarea
                  value={novoEspaco.descricao}
                  onChange={(e) => atualizarNovoEspaco("descricao", e.target.value)}
                  disabled={salvandoEspaco}
                />
              </div>
              <div className="vertical gap5">
                <label>Imagem:</label>
                <ImageDropzone
                  id="imagemNovoEspaco"
                  label="Arraste a imagem do espaço aqui ou clique para selecionar"
                  disabled={salvandoEspaco}
                  onFiles={selecionarImagemEspaco}
                />
              </div>
              <div className="horizontal gap10 spaceEnd">
                <button
                  type="button"
                  onClick={() => setAdicionandoEspaco(false)}
                  disabled={salvandoEspaco}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={adicionarEspaco}
                  disabled={salvandoEspaco}
                >
                  {salvandoEspaco ? "Salvando..." : "Adicionar Espaço"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL EDITAR ESPAÇO */}
      {editandoEspaco &&
        createPortal(
          <div
            className="modalOverlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !salvandoEspaco) {
                setEditandoEspaco(null);
                setImagemEdicao(null);
              }
            }}
          >
            <div
              className="modalCard vertical gap15"
              role="dialog"
              aria-modal="true"
              aria-labelledby="editarEspacoTitulo"
            >
              <h3 id="editarEspacoTitulo">Editar Espaço</h3>
                <div
                  className="espacoAdminModalPreview"
                  role="img"
                  aria-label={`Imagem atual de ${editandoEspaco.titulo}`}
                  style={{
                    backgroundImage: `url("${imagensEspacos[editandoEspaco.id] || imgNotFound}")`,
                  }}
                />
              <div className="vertical gap5">
                <label>Título:</label>
                <input
                  type="text"
                  autoFocus
                  value={editandoEspaco.titulo}
                  onChange={(e) =>
                    setEditandoEspaco({ ...editandoEspaco, titulo: e.target.value })
                  }
                  disabled={salvandoEspaco}
                />
              </div>
              <div className="vertical gap5">
                <label>Descrição:</label>
                <AutoResizeTextarea
                  value={editandoEspaco.descricao}
                  onChange={(e) =>
                    setEditandoEspaco({ ...editandoEspaco, descricao: e.target.value })
                  }
                  disabled={salvandoEspaco}
                />
              </div>
              <div className="vertical gap5">
                <label>Substituir Imagem (Opcional):</label>
                <ImageDropzone
                  id="imagemEdicaoEspaco"
                  label="Arraste uma nova imagem ou clique para substituir"
                  disabled={salvandoEspaco}
                  onFiles={selecionarImagemEdicao}
                />
              </div>
              <div className="horizontal gap10 spaceEnd">
                <button
                  type="button"
                  onClick={() => setEditandoEspaco(null)}
                  disabled={salvandoEspaco}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={salvarEdicaoEspaco}
                  disabled={salvandoEspaco}
                >
                  {salvandoEspaco ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {cropBannerAberto && cropBannerSrc &&
        createPortal(
          <ImageCropperModal
            imageSrc={cropBannerSrc}
            title="Ajustar banner da página inicial"
            aspectRatio="wide"
            size={560}
            onCropComplete={concluirRecorteBanner}
            onCancel={() => {
              setCropBannerAberto(false);
              setCropBannerSrc(null);
              setNovoBannerInicio(null);
            }}
          />,
          document.body
        )}

      {previewBannerAberto &&
        createPortal(
          <div
            className="homepagePreviewOverlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setPreviewBannerAberto(false);
              }
            }}
          >
            <section
              className="homepagePreviewDialog vertical gap15"
              role="dialog"
              aria-modal="true"
              aria-label="Pré-visualização da página inicial"
            >
              <div className="horizontal alignCenter spaceBetween">
                <h2>Pré-visualização da página inicial</h2>
                <div className="horizontal alignCenter gap10">
                  <Switch
                    options={["Antes", "Depois"]}
                    value={modoPreviewBanner}
                    onChange={setModoPreviewBanner}
                    style="traced"
                  />
                  <button
                    type="button"
                    className="homepagePreviewClose"
                    onClick={() => setPreviewBannerAberto(false)}
                    aria-label="Fechar pré-visualização"
                  >
                    ×
                  </button>
                </div>
              </div>
              <iframe
                ref={iframePreviewRef}
                className="homepagePreviewIframe"
                src="/?bannerPreview=1"
                title="Página inicial"
                onLoad={enviarBannerParaPreview}
              />
            </section>
          </div>,
          document.body
        )}
    </ProtectedRoute>
  );
}