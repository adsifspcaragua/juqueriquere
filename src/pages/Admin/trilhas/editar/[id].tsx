import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { db, type ImagemDB, type TrilhaDB } from "../../../../lib/dexie.ts";
import { deleteById, supabase } from "../../../../lib/services/crud";
import { deletarImagens } from "../../../../lib/services/images.ts";

import SimpleButton from "../../../../components/ui/buttons/SimpleButton.tsx";
import { icons } from "../../../../components/ui/icons";
import ImageEditCarousel, {
    ImageEditCarouselAltText,
} from "../../../../components/ui/ImageEditCarousel";
import AutoResizeTextarea from "../../../../utils/AutoResizeTextarea.tsx";
import Map from "../../../../components/ui/Map/Map.tsx";

import { convertToWebP, fileToBase64 } from "../../../../utils/imageConverter.ts";
import { convertKmlToGeoJson } from "../../../../utils/kmlConverter.ts";
import { uploadImagem } from "../../../../lib/services/images.ts";
import ProtectedRoute from "../../../../components/Protected.tsx";
import type { FeatureCollection, Geometry } from "geojson";

import '../../../_styles/admin.css';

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

export default function EditarTrilha() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [trilha, setTrilha] = useState<TrilhaDB | null>(null);
    const [carregando, setCarregando] = useState(false);
    const [excluindo, setExcluindo] = useState(false);
    const [modalDelete, setModalDelete] = useState(false);

    // Estados para o KML/GeoJSON e Cor
    const [geojsonTrilha, setGeojsonTrilha] = useState<FeatureCollection<Geometry | null> | null>(null);
    const [nomeArquivoKml, setNomeArquivoKml] = useState<string | null>(null);
    const [corIdentificacao, setCorIdentificacao] = useState("#000000");

    // Estados para controle das imagens
    const [imagensSalvas, setImagensSalvas] = useState<ImagemDB[]>([]);
    const [imagensSalvasUrls, setImagensSalvasUrls] = useState<Record<number, string>>({});
    const [imagensDeletadasIds, setImagensDeletadasIds] = useState<number[]>([]);

    const [novasImagens, setNovasImagens] = useState<File[]>([]);
    const [novasImagensBase64, setNovasImagensBase64] = useState<string[]>([]);
    const [novasImagensLegendas, setNovasImagensLegendas] = useState<string[]>([]);
    const rotaInputRef = useRef<HTMLInputElement>(null);
    const imagensInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        async function load() {
            try {
                const idNumerico = Number(id);

                if (!id || Number.isNaN(idNumerico)) {
                    console.error("ID da trilha inválido:", id);
                    setTrilha(null);
                    return;
                }

                // Busca trilha no Dexie ou Supabase
                let data = await db.trilhas.get(idNumerico);

                if (!data) {
                    const { data: trilhaSupabase, error } = await supabase
                        .from("trilhas")
                        .select("*")
                        .eq("id", idNumerico)
                        .single();

                    if (error) throw error;

                    data = trilhaSupabase;
                    await db.trilhas.put(data as TrilhaDB);
                }

                setTrilha(data ?? null);

                if (data?.cor_identificacao) {
                    setCorIdentificacao(data.cor_identificacao);
                }

                if (data?.geometria && "features" in data.geometria) {
                    setGeojsonTrilha(data.geometria);
                }

                // Busca imagens vinculadas
                const imgs = await db.imagens
                    .where("trilha_id")
                    .equals(idNumerico)
                    .toArray();

                setImagensSalvas(imgs);

                const urls: Record<number, string> = {};
                for (const img of imgs) {
                    if (img.arquivo instanceof Blob && img.id != null) {
                        urls[img.id] = URL.createObjectURL(img.arquivo);
                    }
                }
                setImagensSalvasUrls(urls);

            } catch (error) {
                console.error("Erro ao carregar trilha:", error);
                setTrilha(null);
            }
        }

        load();

        return () => {
            setImagensSalvasUrls((urls) => {
                Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
                return {};
            });
        };
    }, [id]);

    // Função para filtrar e remover a linha clicada
    function handleRemoveLine(indexToRemove: number) {
        if (!geojsonTrilha) return;

        const novasFeatures = geojsonTrilha.features.filter((_, idx) => idx !== indexToRemove);

        if (novasFeatures.length === 0) {
            setGeojsonTrilha(null);
        } else {
            setGeojsonTrilha({
                ...geojsonTrilha,
                features: novasFeatures
            });
        }
    }

    async function handleKmlChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        setNomeArquivoKml(file.name);

        try {
            const geojsonConvertido = await convertKmlToGeoJson(file);
            setGeojsonTrilha(geojsonConvertido);
        } catch (error: unknown) {
            console.error(error);
            alert(mensagemErro(error));
            setNomeArquivoKml(null);
        }
    }

    async function handleFiles(files: File[]) {
        if (files.length === 0) return;

        try {
            const novosBase64 = await Promise.all(files.map(fileToBase64));
            setNovasImagens((prev) => [...prev, ...files]);
            setNovasImagensBase64((prev) => [...prev, ...novosBase64]);
            setNovasImagensLegendas((prev) => [
                ...prev,
                ...files.map(() => "Texto alternativo")
            ]);
        } catch (error) {
            console.error(error);
            alert("Erro ao carregar a visualização das imagens.");
        }
    }

    function handleRemoveSavedImage(img: ImagemDB, indexToRemove: number) {
        if (img.id) {
            setImagensDeletadasIds((prev) => [...prev, img.id!]);

            const url = imagensSalvasUrls[img.id];
            if (url) URL.revokeObjectURL(url);

            setImagensSalvasUrls((prev) => {
                const novas = { ...prev };
                delete novas[img.id!];
                return novas;
            });
        }

        setImagensSalvas((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    }

    function handleRemoveNewImage(indexToRemove: number) {
        setNovasImagens((prev) => prev.filter((_, idx) => idx !== indexToRemove));
        setNovasImagensBase64((prev) => prev.filter((_, idx) => idx !== indexToRemove));
        setNovasImagensLegendas((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    }

    function handleSavedImageLegendChange(imageId: number, value: string) {
        setImagensSalvas((prev) =>
            prev.map((img) =>
                img.id === imageId
                    ? { ...img, legenda: value }
                    : img
            )
        );
    }

    function handleNewImageLegendChange(index: number, value: string) {
        setNovasImagensLegendas((prev) => {
            const novas = [...prev];
            novas[index] = value;
            return novas;
        });
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setCarregando(true);

        try {
            const formData = new FormData(e.currentTarget);
            const idNumerico = Number(id);

            const dadosTrilha = {
                nome: formData.get("nome") as string,
                cor_identificacao: corIdentificacao,
                dificuldade: formData.get("dificuldade") as string,
                extensao: formData.get("extensao") as string,
                duracao: formData.get("duracao") as string,
                descricao_curta: formData.get("descricao_curta") as string,
                descricao: formData.get("descricao") as string,
                equipamento_recomendado: formData.get("equipamento_recomendado") as string,
                atencao: formData.get("atencao") as string,
                geometria: geojsonTrilha,
            };

            // 1. Atualiza no Supabase
            const { data: trilhaAtualizada, error: erroTrilha } = await supabase
                .from("trilhas")
                .update(dadosTrilha)
                .eq("id", idNumerico)
                .select()
                .single();

            if (erroTrilha) throw erroTrilha;

            // 2. Sincroniza no Dexie
            const trilhaExistenteDexie = await db.trilhas.get(idNumerico);
            const trilhaParaDexie: TrilhaDB = {
                ...trilhaExistenteDexie,
                ...trilhaAtualizada,
            };
            await db.trilhas.put(trilhaParaDexie);

            // 3. Processa exclusão de imagens
            if (imagensDeletadasIds.length > 0) {
                const { error: erroDeletar } = await supabase
                    .from("imagens")
                    .delete()
                    .in("id", imagensDeletadasIds);

                if (erroDeletar) throw erroDeletar;

                await db.imagens.bulkDelete(imagensDeletadasIds);
                setImagensDeletadasIds([]);
            }

            // 4. Atualiza as legendas das imagens já salvas
            if (imagensSalvas.length > 0) {
                for (const imagem of imagensSalvas) {
                    if (imagem.id == null) continue;

                    const { error: erroLegenda } = await supabase
                        .from("imagens")
                        .update({ legenda: imagem.legenda })
                        .eq("id", imagem.id);

                    if (erroLegenda) throw erroLegenda;

                    await db.imagens.update(imagem.id, {
                        legenda: imagem.legenda
                    });
                }
            }

            // 5. Processa novas imagens
            if (novasImagens.length > 0) {
                const dadosImagens = [];
                const imagensConvertidas: Blob[] = [];

                for (let index = 0; index < novasImagens.length; index++) {
                    const file = novasImagens[index];
                    const blobWebP = await convertToWebP(file, 0.8);

                    imagensConvertidas.push(blobWebP);

                    const nomeArquivo = `${crypto.randomUUID()}.webp`;
                    const caminho = `trilhas/${nomeArquivo}`;

                    await uploadImagem(blobWebP, caminho);

                    dadosImagens.push({
                        trilha_id: idNumerico,
                        ponto_interesse_id: null,
                        caminho_arquivo: caminho,
                        legenda: novasImagensLegendas[index] || "Texto alternativo",
                    });
                }

                const { data: novasImagensSalvas, error: erroImagens } = await supabase
                    .from("imagens")
                    .insert(dadosImagens)
                    .select();

                if (erroImagens) throw erroImagens;

                if (novasImagensSalvas) {
                    const imagensDexie = novasImagensSalvas.map((imagem, index) => ({
                        ...imagem,
                        arquivo: imagensConvertidas[index]
                    }));

                    await db.imagens.bulkPut(imagensDexie);

                    setImagensSalvas((prev) => [...prev, ...imagensDexie]);
                    setImagensSalvasUrls((prev) => {
                        const novasUrls = { ...prev };
                        imagensDexie.forEach((imagem) => {
                            if (imagem.id != null && imagem.arquivo instanceof Blob) {
                                novasUrls[imagem.id] = URL.createObjectURL(imagem.arquivo);
                            }
                        });
                        return novasUrls;
                    });
                }

                setNovasImagens([]);
                setNovasImagensBase64([]);
                setNovasImagensLegendas([]);
            }

            alert("Trilha atualizada com sucesso!");
        } catch (error: unknown) {
            console.error("Erro ao atualizar trilha:", error);
            alert(`Erro ao atualizar: ${mensagemErro(error)}`);
        } finally {
            setCarregando(false);
        }
    }

    async function excluirTrilha() {
        if (!trilha || !id || Number.isNaN(Number(id))) return;

        setExcluindo(true);

        try {
            const idNumerico = Number(id);
            const { data: imagensSupabase, error: erroImagens } = await supabase
                .from("imagens")
                .select("id, caminho_arquivo")
                .eq("trilha_id", idNumerico);

            if (erroImagens) throw erroImagens;

            const imagens = imagensSupabase || [];
            const caminhosStorage = imagens
                .map((imagem) => imagem.caminho_arquivo)
                .filter((caminho): caminho is string => Boolean(caminho));

            if (caminhosStorage.length > 0) {
                await deletarImagens(caminhosStorage);
            }

            if (imagens.length > 0) {
                const idsImagens = imagens.map((imagem) => imagem.id);
                for (const idImagem of idsImagens) {
                    await deleteById("imagens", idImagem);
                }
                await db.imagens.bulkDelete(idsImagens);
            }

            await deleteById("trilhas", idNumerico);
            await db.trilhas.delete(idNumerico);
            setModalDelete(false);
            navigate("/admin/trilhas");
        } catch (error) {
            console.error("Erro ao excluir trilha e suas imagens:", error);
            const mensagem = error instanceof Error ? error.message : String(error);
            alert(`Erro ao excluir trilha: ${mensagem}`);
        } finally {
            setExcluindo(false);
        }
    }

    if (!trilha) {
        return <h1>Trilha não encontrada</h1>;
    }

    const totalImagens = imagensSalvas.length + novasImagens.length;

    return (
        <ProtectedRoute>
            <div className="paddingHeader"></div>

            <section className="conteudo vertical gap15">
                <SimpleButton path="/admin/trilhas" type="back" icon="setaBack">
                    Voltar
                </SimpleButton>

                <h1>Editar {trilha.nome}</h1>

                <form className="card vertical gap15" onSubmit={handleSubmit}>
                    <div className="editFormActions">
                        <button type="submit" disabled={carregando || excluindo}>
                            <img src={icons.dark.Save} alt="" />
                            {carregando ? "Salvando..." : "Salvar alterações"}
                        </button>
                        <button
                            type="button"
                            className="btn-red"
                            onClick={() => setModalDelete(true)}
                            disabled={carregando || excluindo}
                        >
                            <img src={icons.dark.Trash} alt="" />
                            Excluir trilha
                        </button>
                    </div>

                    <div className="desktopWrap">
                        <div className="vertical gap15">
                            <div className="vertical gap5">
                                <label>Nome:</label>
                                <input name="nome" defaultValue={trilha.nome} required disabled={carregando} />
                            </div>
                            <div className="vertical gap5">
                                <label>Cor de Identificação (Hexadecimal):</label>
                                <input
                                    type="color"
                                    name="cor_identificacao"
                                    value={corIdentificacao}
                                    onChange={(e) => setCorIdentificacao(e.target.value)}
                                    required
                                    disabled={carregando}
                                    style={{ height: "40px", width: "100%", cursor: "pointer" }}
                                />
                            </div>
                            <div className="desktopWrap3 gap15">
                                <div className="vertical gap5">
                                    <label>Dificuldade:</label>
                                    <select name="dificuldade" defaultValue={trilha.dificuldade} required disabled={carregando}>
                                        <option value="">Selecione...</option>
                                        <option value="Fácil">Fácil</option>
                                        <option value="Moderada">Moderada</option>
                                        <option value="Difícil">Difícil</option>
                                    </select>
                                </div>
                                <div className="vertical gap5">
                                    <label>Extensão:</label>
                                    <input name="extensao" defaultValue={trilha.extensao} required disabled={carregando} />
                                </div>
                                <div className="vertical gap5">
                                    <label>Duração Estimada:</label>
                                    <input name="duracao" defaultValue={trilha.duracao} required disabled={carregando} />
                                </div>
                            </div>
                            <div className="vertical gap5">
                                <label>Descrição Curta:</label>
                                <input name="descricao_curta" defaultValue={trilha.descricao_curta} required disabled={carregando} maxLength={150} />
                            </div>
                            <div className="vertical gap5">
                                <label>Descrição Detalhada:</label>
                                <AutoResizeTextarea name="descricao" defaultValue={trilha.descricao} required disabled={carregando} />
                            </div>
                            <div className="vertical gap5">
                                <label>Equipamento Recomendado:</label>
                                <AutoResizeTextarea name="equipamento_recomendado" defaultValue={trilha.equipamento_recomendado} disabled={carregando} />
                            </div>
                            <div className="vertical gap5">
                                <label>Atenção / Avisos:</label>
                                <AutoResizeTextarea name="atencao" defaultValue={trilha.atencao} disabled={carregando} />
                            </div>
                        </div>
                        <div className="vertical gap15">
                            <div className="vertical gap5">
                                <label className="routeSectionLabel">Rota</label>
                                <div className="routeFileUpload">
                                    <div className="imageUploadHeader">
                                        <div className="imageUploadSummary">
                                            <span>Arquivo de rota (KML)</span>
                                            <p>Selecione um arquivo para atualizar a rota.</p>
                                        </div>
                                        <button
                                            type="button"
                                            className="imageUploadAddButton"
                                            onClick={() => rotaInputRef.current?.click()}
                                            disabled={carregando}
                                            aria-label="Selecionar arquivo KML da rota"
                                        >
                                            <img src={icons.dark.PlusDark} alt="" />
                                            Selecionar KML
                                        </button>
                                        <input
                                            ref={rotaInputRef}
                                            type="file"
                                            accept=".kml"
                                            onChange={handleKmlChange}
                                            disabled={carregando}
                                            hidden
                                        />
                                    </div>
                                    {nomeArquivoKml ? (
                                        <p className="routeFileStatus isNew">
                                            Novo arquivo: {nomeArquivoKml} carregado ({geojsonTrilha?.features?.length || 0} linha(s) encontrada(s)).
                                        </p>
                                    ) : geojsonTrilha ? (
                                        <p className="routeFileStatus">
                                            Rota atual carregada ({geojsonTrilha?.features?.length || 0} linha(s)).
                                        </p>
                                    ) : (
                                        <p className="routeFileStatus">Nenhuma rota carregada.</p>
                                    )}
                                    {geojsonTrilha && (
                                        <div className="vertical gap5">
                                            <label>
                                                <strong>Pré-visualização da Rota:</strong>
                                                <span style={{ fontSize: "0.85rem", color: "#666", marginLeft: "8px" }}>
                                                    (Clique em uma linha para removê-la)
                                                </span>
                                            </label>
                                            <div style={{ height: "380px", width: "100%" }}>
                                                <Map
                                                    previewGeoJson={geojsonTrilha}
                                                    previewColor={corIdentificacao}
                                                    onDeleteLine={handleRemoveLine}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="vertical gap15 imageUploadSection">
                                <div className="imageUploadHeader">
                                    <div className="imageUploadSummary">
                                        <span>Imagens da trilha</span>
                                        <p>
                                            {totalImagens} {totalImagens === 1 ? "imagem cadastrada" : "imagens cadastradas"}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="imageUploadAddButton"
                                        onClick={() => imagensInputRef.current?.click()}
                                        disabled={carregando}
                                        aria-label="Adicionar imagens à trilha"
                                    >
                                        <img src={icons.dark.PlusDark} alt="" />
                                        Adicionar
                                    </button>
                                    <input
                                        ref={imagensInputRef}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={(event) => {
                                            void handleFiles(Array.from(event.target.files ?? []));
                                            event.target.value = "";
                                        }}
                                        disabled={carregando}
                                        hidden
                                    />
                                </div>
                                {totalImagens > 0 && (
                                    <div className="vertical gap5">
                                        <ImageEditCarousel
                                            disabled={carregando}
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
                                                                    handleSavedImageLegendChange(
                                                                        img.id!,
                                                                        value
                                                                    )
                                                                }
                                                                required
                                                                disabled={carregando}
                                                            />
                                                        </div>
                                                    ),
                                                })),
                                                ...novasImagens.map((file, idx) => ({
                                                    key: `nova-${idx}`,
                                                    src: novasImagensBase64[idx] ?? "",
                                                    alt: file.name,
                                                    removeLabel: `Remover imagem ${file.name}`,
                                                    onRemove: () => handleRemoveNewImage(idx),
                                                    details: (
                                                        <>
                                                            <div className="vertical gap5">
                                                                <label>Texto alternativo:</label>
                                                                <ImageEditCarouselAltText
                                                                    value={novasImagensLegendas[idx] ?? ""}
                                                                    onChange={(value) =>
                                                                        handleNewImageLegendChange(
                                                                            idx,
                                                                            value
                                                                        )
                                                                    }
                                                                    required
                                                                    disabled={carregando}
                                                                />
                                                            </div>
                                                            <p>{file.name} (Nova)</p>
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
                            <h2>Excluir trilha {trilha.nome}?</h2>
                            <p>Esta ação não pode ser revertida e apagará todas as imagens associadas.</p>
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
                                    onClick={excluirTrilha}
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