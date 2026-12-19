import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { deleteById, supabase } from "../../../../lib/services/crud";
import { db, type ImagemDB, type PontoInteresseDB } from "../../../../lib/dexie.ts";
import { createPortal } from "react-dom";
import SimpleButton from "../../../../components/ui/buttons/SimpleButton.tsx";
import { icons } from "../../../../components/ui/icons";
import ImageEditCarousel, {
    ImageEditCarouselAltText,
} from "../../../../components/ui/ImageEditCarousel";
import AutoResizeTextarea from "../../../../utils/AutoResizeTextarea.tsx";
import { convertToWebP } from "../../../../utils/imageConverter.ts";
import { uploadImagem } from "../../../../lib/services/images.ts";
import ProtectedRoute from "../../../../components/Protected.tsx";

import "../../../_styles/admin.css";

interface Trilha {
    id: number;
    nome: string;
}

interface NovaImagemPreview {
    file: File;
    previewUrl: string;
    legenda: string;
}

function mensagemErro(error: unknown): string {
    if (
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string" &&
        error.message
    ) {
        return error.message;
    }
    return String(error);
}

export default function EditarPontoInteresse() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [trilhas, setTrilhas] = useState<Trilha[]>([]);
    const [pontoAtual, setPontoAtual] = useState<PontoInteresseDB | null>(null);
    const [trilhaSelecionada, setTrilhaSelecionada] = useState<number | null>(null);

    const [carregandoDados, setCarregandoDados] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [excluindo, setExcluindo] = useState(false);
    const [modalDelete, setModalDelete] = useState(false);

    // Controle de imagens
    const [imagensSalvas, setImagensSalvas] = useState<ImagemDB[]>([]);
    const [imagensSalvasUrls, setImagensSalvasUrls] = useState<Record<number, string>>({});
    const [imagensDeletadasIds, setImagensDeletadasIds] = useState<number[]>([]);
    const [novasImagens, setNovasImagens] = useState<NovaImagemPreview[]>([]);
    const imagensInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const urlsParaLimpar: string[] = [];

        async function carregarDadosIniciais() {
            const idNumerico = Number(id);
            if (!id || Number.isNaN(idNumerico)) {
                setCarregandoDados(false);
                return;
            }

            try {
                const [trilhasOffline, pontoOffline, imagensOffline] = await Promise.all([
                    db.trilhas.toArray(),
                    db.pontos_interesse.get(idNumerico),
                    db.imagens.where({ ponto_interesse_id: idNumerico }).toArray(),
                ]);

                // 1. Trilhas
                if (trilhasOffline.length > 0) {
                    setTrilhas(trilhasOffline);
                } else {
                    const { data: trilhasData } = await supabase
                        .from("trilhas")
                        .select("id, nome")
                        .order("nome");
                    if (trilhasData) setTrilhas(trilhasData);
                }

                // 2. Ponto de Interesse
                if (pontoOffline) {
                    setPontoAtual(pontoOffline);
                    setTrilhaSelecionada(pontoOffline.trilha_id ?? null);
                } else {
                    const { data: pontoData, error: pontoError } = await supabase
                        .from("pontos_interesse")
                        .select("*")
                        .eq("id", idNumerico)
                        .single();

                    if (pontoError) throw pontoError;
                    if (pontoData) {
                        setPontoAtual(pontoData);
                        setTrilhaSelecionada(pontoData.trilha_id ?? null);
                        await db.pontos_interesse.put(pontoData as PontoInteresseDB);
                    }
                }

                // 3. Imagens do Ponto
                setImagensSalvas(imagensOffline);
                const urls: Record<number, string> = {};

                for (const imagem of imagensOffline) {
                    if (imagem.arquivo instanceof Blob && imagem.id != null) {
                        const objectUrl = URL.createObjectURL(imagem.arquivo);
                        urls[imagem.id] = objectUrl;
                        urlsParaLimpar.push(objectUrl);
                    }
                }
                setImagensSalvasUrls(urls);
            } catch (error) {
                console.error("Erro ao carregar dados:", error);
                alert("Erro ao carregar os dados do ponto de interesse.");
            } finally {
                setCarregandoDados(false);
            }
        }

        carregarDadosIniciais();

        return () => {
            urlsParaLimpar.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [id]);

    // Limpa ObjectURLs de novas imagens ao desmontar
    useEffect(() => {
        return () => {
            novasImagens.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        };
    }, [novasImagens]);

    function handleRemoveSavedImage(img: ImagemDB, indexToRemove: number) {
        if (img.id != null) {
            setImagensDeletadasIds((prev) => [...prev, img.id!]);

            const url = imagensSalvasUrls[img.id];
            if (url) URL.revokeObjectURL(url);

            setImagensSalvasUrls((prev) => {
                const resto = { ...prev };
                delete resto[img.id!];
                return resto;
            });
        }

        setImagensSalvas((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    }

    function handleRemoveNewImage(indexToRemove: number) {
        setNovasImagens((prev) => {
            const alvo = prev[indexToRemove];
            if (alvo) URL.revokeObjectURL(alvo.previewUrl);
            return prev.filter((_, idx) => idx !== indexToRemove);
        });
    }

    function handleSavedImageLegendChange(imageId: number, value: string) {
        setImagensSalvas((prev) =>
            prev.map((img) => (img.id === imageId ? { ...img, legenda: value } : img))
        );
    }

    function handleNewImageLegendChange(index: number, value: string) {
        setNovasImagens((prev) =>
            prev.map((item, idx) => (idx === index ? { ...item, legenda: value } : item))
        );
    }

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(e.target.files ?? []);
        if (files.length === 0) return;

        const adicionadas: NovaImagemPreview[] = files.map((file) => ({
            file,
            previewUrl: URL.createObjectURL(file),
            legenda: "Texto alternativo",
        }));
        setNovasImagens((prev) => [...prev, ...adicionadas]);
        e.target.value = "";
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSalvando(true);

        try {
            const formData = new FormData(e.currentTarget);
            const idNumerico = Number(id);

            const dadosAtualizados = {
                trilha_id: trilhaSelecionada,
                nome: formData.get("nome") as string,
                descricao: formData.get("descricao") as string,
                planta: formData.get("planta") as string,
                latitude: formData.get("latitude") ? Number(formData.get("latitude")) : null,
                longitude: formData.get("longitude") ? Number(formData.get("longitude")) : null,
            };

            // 1. Atualiza o Ponto de Interesse no Supabase e Dexie
            const { data: pontoAtualizado, error: errorPonto } = await supabase
                .from("pontos_interesse")
                .update(dadosAtualizados)
                .eq("id", idNumerico)
                .select()
                .single();

            if (errorPonto) throw errorPonto;

            await db.pontos_interesse.put({
                ...pontoAtual,
                ...pontoAtualizado,
            } as PontoInteresseDB);

            // 2. Remove imagens deletadas
            if (imagensDeletadasIds.length > 0) {
                const { error: erroDeleteImagens } = await supabase
                    .from("imagens")
                    .delete()
                    .in("id", imagensDeletadasIds);

                if (erroDeleteImagens) throw erroDeleteImagens;

                await db.imagens.bulkDelete(imagensDeletadasIds);
                setImagensDeletadasIds([]);
            }

            // 3. Atualiza legendas das imagens existentes em paralelo
            const imagensComId = imagensSalvas.filter((img) => img.id != null);
            if (imagensComId.length > 0) {
                await Promise.all(
                    imagensComId.map(async (imagem) => {
                        const { error } = await supabase
                            .from("imagens")
                            .update({ legenda: imagem.legenda })
                            .eq("id", imagem.id!);

                        if (error) throw error;
                        await db.imagens.update(imagem.id!, { legenda: imagem.legenda });
                    })
                );
            }

            // 4. Converte e envia novas imagens em paralelo
            if (novasImagens.length > 0) {
                const uploads = await Promise.all(
                    novasImagens.map(async (item) => {
                        const blobWebP = await convertToWebP(item.file, 0.8);
                        const caminho = `pontos/${crypto.randomUUID()}.webp`;

                        await uploadImagem(blobWebP, caminho);

                        return {
                            blobWebP,
                            registro: {
                                trilha_id: null,
                                ponto_interesse_id: idNumerico,
                                caminho_arquivo: caminho,
                                legenda: item.legenda || `Imagem de ${pontoAtualizado.nome}`,
                            },
                        };
                    })
                );

                const { data: imagensInseridas, error: erroInsertImagens } = await supabase
                    .from("imagens")
                    .insert(uploads.map((u) => u.registro))
                    .select();

                if (erroInsertImagens) throw erroInsertImagens;

                if (imagensInseridas) {
                    const imagensDexie = imagensInseridas.map((imagem, index) => ({
                        ...imagem,
                        arquivo: uploads[index].blobWebP,
                    }));

                    await db.imagens.bulkPut(imagensDexie as ImagemDB[]);
                }
            }

            alert("Ponto de interesse atualizado com sucesso!");
            navigate("/admin/pontos");
        } catch (error: unknown) {
            console.error("Erro ao atualizar ponto:", error);
            alert(`Erro ao atualizar: ${mensagemErro(error)}`);
        } finally {
            setSalvando(false);
        }
    }

    async function excluirPonto() {
        if (!pontoAtual || !id || Number.isNaN(Number(id))) return;

        setExcluindo(true);

        try {
            const idNumerico = Number(id);
            await deleteById("pontos_interesse", idNumerico);
            await db.pontos_interesse.delete(idNumerico);
            setModalDelete(false);
            navigate("/admin/pontos");
        } catch (error) {
            console.error("Erro ao excluir ponto de interesse:", error);
            const mensagem = error instanceof Error ? error.message : String(error);
            alert(`Erro ao excluir ponto: ${mensagem}`);
        } finally {
            setExcluindo(false);
        }
    }

    if (carregandoDados) {
        return <p style={{ padding: "20px" }}>Carregando dados...</p>;
    }

    if (!pontoAtual) {
        return <h1 style={{ padding: "20px" }}>Ponto de interesse não encontrado</h1>;
    }

    const totalImagens = imagensSalvas.length + novasImagens.length;

    return (
        <ProtectedRoute>
            <div className="paddingHeader"></div>

            <section className="conteudo vertical gap15">
                <SimpleButton path="/admin/pontos" type="back" icon="setaBack">
                    Voltar
                </SimpleButton>

                <h1>Editar {pontoAtual.nome}</h1>

                <form className="card vertical gap15" onSubmit={handleSubmit}>
                    <div className="editFormActions">
                        <button type="submit" disabled={salvando || excluindo}>
                            <img src={icons.dark.Save} alt="" />
                            {salvando ? "Salvando..." : "Salvar alterações"}
                        </button>
                        <button
                            type="button"
                            className="btn-red"
                            onClick={() => setModalDelete(true)}
                            disabled={salvando || excluindo}
                        >
                            <img src={icons.dark.Trash} alt="" />
                            Excluir ponto
                        </button>
                    </div>

                    <div className="desktopWrap">
                        {/* Coluna 1: Informações do Ponto */}
                        <div className="vertical gap15">
                            <div className="vertical gap5">
                                <label>Trilha:</label>
                                <select
                                    name="trilha"
                                    value={trilhaSelecionada ?? ""}
                                    onChange={(e) =>
                                        setTrilhaSelecionada(e.target.value ? Number(e.target.value) : null)
                                    }
                                    disabled={salvando}
                                >
                                    <option value="">Ponto não pertence a nenhuma trilha</option>
                                    {trilhas.map((trilha) => (
                                        <option key={trilha.id} value={trilha.id}>
                                            {trilha.nome}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="vertical gap5">
                                <label>Nome:</label>
                                <input
                                    name="nome"
                                    defaultValue={pontoAtual.nome}
                                    required
                                    disabled={salvando}
                                />
                            </div>

                            <div className="vertical gap5">
                                <label>Nome científico:</label>
                                <input
                                    name="planta"
                                    defaultValue={pontoAtual.planta}
                                    disabled={salvando}
                                />
                            </div>

                            <div className="vertical gap5">
                                <label>Descrição:</label>
                                <AutoResizeTextarea
                                    name="descricao"
                                    defaultValue={pontoAtual.descricao || ""}
                                    placeholder="Descreva o ponto de interesse..."
                                    disabled={salvando}
                                />
                            </div>
                        </div>

                        {/* Coluna 2: Coordenadas e Imagens */}
                        <div className="vertical gap15">
                            <div className="horizontal gap15">
                                <div className="vertical gap5" style={{ flex: 1 }}>
                                    <label>Latitude:</label>
                                    <input
                                        type="number"
                                        step="any"
                                        name="latitude"
                                        defaultValue={pontoAtual.latitude ?? ""}
                                        disabled={salvando}
                                    />
                                </div>

                                <div className="vertical gap5" style={{ flex: 1 }}>
                                    <label>Longitude:</label>
                                    <input
                                        type="number"
                                        step="any"
                                        name="longitude"
                                        defaultValue={pontoAtual.longitude ?? ""}
                                        disabled={salvando}
                                    />
                                </div>
                            </div>

                            <div className="vertical gap15">
                                <div className="imageUploadHeader">
                                    <div className="imageUploadSummary">
                                        <span>Imagens do ponto</span>
                                        <p>
                                            {totalImagens} {totalImagens === 1 ? "imagem cadastrada" : "imagens cadastradas"}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="imageUploadAddButton"
                                        onClick={() => imagensInputRef.current?.click()}
                                        disabled={salvando}
                                        aria-label="Adicionar imagens ao ponto"
                                    >
                                        <img src={icons.dark.PlusDark} alt="" />
                                        Adicionar
                                    </button>
                                    <input
                                        ref={imagensInputRef}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleFileChange}
                                        disabled={salvando}
                                        hidden
                                    />
                                </div>

                                {totalImagens > 0 && (
                                    <div className="vertical gap5">
                                        <ImageEditCarousel
                                            disabled={salvando}
                                            items={[
                                                ...imagensSalvas.map((img, idx) => ({
                                                    key: `salva-${img.id ?? idx}`,
                                                    src: img.id != null ? imagensSalvasUrls[img.id] ?? "" : "",
                                                    alt: img.legenda || "Imagem salva",
                                                    removeLabel: `Excluir imagem ${idx + 1}`,
                                                    onRemove: () => handleRemoveSavedImage(img, idx),
                                                    details: (
                                                        <div className="vertical gap5">
                                                            <label>Texto alternativo:</label>
                                                            <ImageEditCarouselAltText
                                                                value={img.legenda ?? ""}
                                                                onChange={(value) =>
                                                                    handleSavedImageLegendChange(img.id!, value)
                                                                }
                                                                required
                                                                disabled={salvando}
                                                            />
                                                        </div>
                                                    ),
                                                })),
                                                ...novasImagens.map((item, idx) => ({
                                                    key: `nova-${idx}`,
                                                    src: item.previewUrl,
                                                    alt: item.file.name,
                                                    removeLabel: `Remover imagem ${item.file.name}`,
                                                    onRemove: () => handleRemoveNewImage(idx),
                                                    details: (
                                                        <>
                                                            <div className="vertical gap5">
                                                                <label>Texto alternativo:</label>
                                                                <ImageEditCarouselAltText
                                                                    value={item.legenda}
                                                                    onChange={(value) =>
                                                                        handleNewImageLegendChange(idx, value)
                                                                    }
                                                                    required
                                                                    disabled={salvando}
                                                                />
                                                            </div>
                                                            <p>{item.file.name} (Nova)</p>
                                                        </>
                                                    ),
                                                })),
                                            ]}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </form>
            </section>

            {modalDelete &&
                createPortal(
                    <div className="modal vertical center editFormDeleteModal">
                        <div className="modal-content card vertical gap15">
                            <h2>Excluir ponto {pontoAtual.nome}?</h2>
                            <p>Esta ação não pode ser revertida.</p>
                            <div className="horizontal btnFull gap15">
                                <button
                                    type="button"
                                    className="btn-dark"
                                    onClick={() => setModalDelete(false)}
                                    disabled={excluindo}
                                >
                                    Manter
                                </button>
                                <button
                                    type="button"
                                    className="btn-red"
                                    onClick={excluirPonto}
                                    disabled={excluindo}
                                >
                                    {excluindo ? "Excluindo..." : "Excluir"}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </ProtectedRoute>
    );
}