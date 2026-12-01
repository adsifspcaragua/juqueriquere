import { useEffect, useMemo, useState } from "react";
import { db, type PontoInteresseDB } from "../../../lib/dexie";
import SimpleButton from "../../../components/ui/buttons/SimpleButton";
import Select from "../../../components/ui/form/Select";
import { createPortal } from "react-dom";
import type Trilha from "../../Trilhas/TrilhaInfo";
import CardPonto from "../../../components/ui/CardPonto";
import ProtectedRoute from "../../../components/Protected";
import QrCodeModal from "../../../components/ui/QrCodeModal";
import '../../_styles/admin.css';

const ORDER_OPTIONS = {
    "Nome A-Z": (a: PontoInteresseDB, b: PontoInteresseDB) => a.nome.localeCompare(b.nome),
    "Nome Z-A": (a: PontoInteresseDB, b: PontoInteresseDB) => b.nome.localeCompare(a.nome),
} as const;

type OrderKey = keyof typeof ORDER_OPTIONS;

export default function AdminPontos() {
    const [orderKey, setOrderKey] = useState<OrderKey>("Nome A-Z");
    const [search, setSearch] = useState("");

    const [pontos, setPontos] = useState<PontoInteresseDB[]>([]);
    const [trilhas, setTrilhas] = useState<Trilha[]>([]);

    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [itemParaQrCode, setItemParaQrCode] = useState<PontoInteresseDB | null>(null);

    useEffect(() => {
        async function loadData() {
            const dadosTrilhas = await db.trilhas.toArray();
            const data = await db.pontos_interesse.toArray();

            if (data) setPontos(data);
            if (dadosTrilhas) setTrilhas(dadosTrilhas as unknown as Trilha[]);
        }

        loadData();
    }, []);

    const trilhaPorId = useMemo(
        () => new Map(trilhas.map((trilha) => [Number(trilha.id), trilha])),
        [trilhas]
    );

    // Aplica a busca por nome do ponto, planta ou nome da trilha e ordena os resultados
    const pontosFiltrados = useMemo(() => {
        const termo = search.toLowerCase().trim();
        return pontos
            .filter((ponto) => {
                if (!termo) return true;

                const nomePonto = ponto.nome?.toLowerCase() || "";
                const plantaPonto = ponto.planta?.toLowerCase() || "";
                const nomeTrilha =
                    (ponto.trilha_id
                        ? trilhaPorId.get(Number(ponto.trilha_id))?.nome.toLowerCase()
                        : "") || "";

                return (
                    nomePonto.includes(termo) ||
                    plantaPonto.includes(termo) ||
                    nomeTrilha.includes(termo)
                );
            })
            .sort(ORDER_OPTIONS[orderKey]);
    }, [orderKey, pontos, search, trilhaPorId]);

    return (
        <ProtectedRoute>
            <div className="paddingHeader2"></div>

            <section className="conteudo vertical gap15 desktopWrap1-2">

                <div className="vertical gap15">
                    <SimpleButton
                        path="/admin/"
                        type="back"
                        icon="setaBack"
                    >
                        Voltar
                    </SimpleButton>
                    <div className="card vertical gap5 adminCard" id="adminPontosCard">
                        <h1>Gerenciar Pontos</h1>
                        <p>
                            Cadastre, edite e organize os pontos do parque.
                        </p>
                    </div>
                    <div
                        className="card vertical gap15 filtrosDesktop right"
                        id="filtros"
                    >
                        <div className="pesquisa horizontal w100 center">
                            <div className="pesquisaIcon"></div>
                            <input
                                type="text"
                                placeholder="Pesquisar por ponto, planta ou trilha..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="horizontal justify w100 center">
                            <SimpleButton
                                path="/admin/pontos/cadastrar"
                                icon="PlusDark"
                                tema="dark"
                                raio="10"
                            >
                                Cadastrar ponto
                            </SimpleButton>
                            <Select
                                options={Object.keys(ORDER_OPTIONS)}
                                value={orderKey}
                                onChange={(value) =>
                                    setOrderKey(value as OrderKey)
                                }
                                style="none"
                            />
                        </div>
                    </div>
                </div>

                {createPortal(
                    <div
                        className="horizontal gap5 filtrosMobile"
                        id="filtros"
                    >
                        <Select
                            options={Object.keys(ORDER_OPTIONS)}
                            value={orderKey}
                            onChange={(value) =>
                                setOrderKey(value as OrderKey)
                            }
                            style="none"
                            compacto
                            icon="select"
                        />

                        <div className="pesquisa horizontal">
                            <div className="pesquisaIcon"></div>
                            <input
                                type="text"
                                placeholder="Pesquisar ponto..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="circleButton">
                            <SimpleButton
                                path="/admin/pontos/cadastrar"
                                icon="Plus"
                            />
                        </div>
                    </div>,
                    document.body
                )}

                <QrCodeModal 
                    isOpen={qrModalOpen} 
                    onClose={() => {
                        setQrModalOpen(false);
                        setItemParaQrCode(null);
                    }} 
                    path={
                        itemParaQrCode
                            ? itemParaQrCode.trilha_id
                                ? `trilha/${itemParaQrCode.trilha_id}/ponto/${itemParaQrCode.id}`
                                : `ponto/${itemParaQrCode.id}`
                            : ''
                    } 
                    title={itemParaQrCode?.nome || ''} 
                />

                <div className="vertical gap15"> 
                    <div className="vertical gap5">
                        <h2>Pontos cadastrados</h2>
                        <h4>({pontosFiltrados.length}) pontos encontrados</h4>
                    </div>

                    <div className="listaGrid desktopWrap gap15">
                        {pontosFiltrados.map((ponto) => (
                            <CardPonto
                                key={ponto.id}
                                ponto={ponto}
                                trilhaId={ponto.trilha_id}
                                adminPath={`/admin/pontos/editar/${ponto.id}`}
                                onQrClick={() => {
                                    setItemParaQrCode(ponto);
                                    setQrModalOpen(true);
                                }}
                            />
                        ))}

                        {pontosFiltrados.length === 0 && (
                            <p style={{ padding: "10px 0" }}>Nenhum ponto encontrado.</p>
                        )}
                    </div>
                </div>

            </section>

            {createPortal(<div className="paddingFooter"></div>, document.body)}
        </ProtectedRoute>
    );
}