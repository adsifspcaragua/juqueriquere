import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { db } from "../../../lib/dexie";
import SimpleButton from "../../../components/ui/buttons/SimpleButton";
import Select from "../../../components/ui/form/Select";
import QrCodeModal from "../../../components/ui/QrCodeModal";
import CardTrilha from "../../../components/ui/CardTrilha";
import ProtectedRoute from "../../../components/Protected";
import type Trilha from "../../Trilhas/TrilhaInfo";

import "../../_styles/admin.css";

export default function AdminTrilhas() {
    const order = {
        "Nome A-Z": (a: Trilha, b: Trilha) =>
            a.nome.localeCompare(b.nome, "pt-BR"),
        "Nome Z-A": (a: Trilha, b: Trilha) =>
            b.nome.localeCompare(a.nome, "pt-BR"),
        "ID Crescente": (a: Trilha, b: Trilha) => a.id - b.id,
        "ID Decrescente": (a: Trilha, b: Trilha) => b.id - a.id,
    } as const;

    type OrderKey = keyof typeof order;

    const [trilhas, setTrilhas] = useState<Trilha[]>([]);
    const [orderKey, setOrderKey] = useState<OrderKey>("ID Crescente");
    const [search, setSearch] = useState("");

    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [itemParaQrCode, setItemParaQrCode] = useState<Trilha | null>(null);

    useEffect(() => {
        async function loadData() {
            const data = await db.trilhas.toArray();
            setTrilhas(data as Trilha[]);
        }
        loadData();
    }, []);

    const trilhasFiltradas = trilhas
        .filter((trilha) =>
            trilha.nome.toLowerCase().includes(search.toLowerCase())
        )
        .sort(order[orderKey]);

    return (
        <ProtectedRoute>
            <div className="paddingHeader2"></div>

            <section className="conteudo vertical gap15 desktopWrap1-2">
                <div className="vertical gap15">
                    <SimpleButton path="/admin/" type="back" icon="setaBack">
                        Voltar
                    </SimpleButton>
                    <div className="card vertical gap5 adminCard" id="adminTrilhasCard">
                        <h1>Gerenciar Trilhas</h1>
                        <p>Cadastre, edite e organize as trilhas do parque.</p>
                    </div>
                    <div className="card vertical gap15 filtrosDesktop" id="filtros">
                        <div className="pesquisa center horizontal">
                            <div className="pesquisaIcon"></div>
                            <input
                                type="text"
                                placeholder="Pesquisar trilha..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="horizontal gap15 justify w100 center">
                            <SimpleButton path="/admin/trilhas/cadastrar" icon="PlusDark" tema="dark" raio="10">
                                Cadastrar trilha
                            </SimpleButton>
                            <Select
                                options={Object.keys(order)}
                                value={orderKey}
                                onChange={(value) => setOrderKey(value as OrderKey)}
                                style="none"
                                icon="select"
                            />
                        </div>
                    </div>
                </div>

                {createPortal(
                    <div className="horizontal gap5 filtrosMobile" id="filtros">
                        <Select
                            options={Object.keys(order)}
                            value={orderKey}
                            onChange={(value) => setOrderKey(value as OrderKey)}
                            style="none"
                            compacto
                            icon="select"
                        />
                        <div className="pesquisa horizontal">
                            <div className="pesquisaIcon"></div>
                            <input
                                type="text"
                                placeholder="Pesquisar trilha..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="circleButton">
                            <SimpleButton path="/admin/trilhas/cadastrar" icon="Plus" />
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
                    path={itemParaQrCode ? `/trilha/${itemParaQrCode.id}` : ""}
                    title={itemParaQrCode?.nome || ""}
                />

                <div className="vertical gap15">
                    <div className="vertical gap5">
                        <h2>Trilhas cadastradas</h2>
                        <h4>{trilhasFiltradas.length} trilha(s) encontrada(s).</h4>
                    </div>

                    <div className="listaGrid desktopWrap gap15">
                        {trilhasFiltradas.map((trilha) => (
                            <CardTrilha
                                key={trilha.id}
                                trilha={trilha}
                                adminPath={`/admin/trilhas/editar/${trilha.id}`}
                                onQrClick={() => {
                                    setItemParaQrCode(trilha);
                                    setQrModalOpen(true);
                                }}
                            />
                        ))}
                    </div>
                </div>
            </section>

            {createPortal(<div className="paddingFooter"></div>, document.body)}
        </ProtectedRoute>
    );
}