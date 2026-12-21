import { useEffect, useMemo, useState } from 'react';
import { usePageTitle } from "../../lib/hooks/usePageTitle";

import { db } from "../../lib/dexie";
import Select from '../../components/ui/form/Select.tsx';
import CardTrilha from '../../components/ui/CardTrilha.tsx';
import type Trilha from './TrilhaInfo';
import { createPortal } from "react-dom";
import '../_styles/trilhas.css';
import '../_styles/listagens.css';
import SimpleButton from '../../components/ui/buttons/SimpleButton.tsx';

type OrderKey = "Nome A-Z" | "Nome Z-A";

const ORDER_OPTIONS: Record<OrderKey, (a: Trilha, b: Trilha) => number> = {
    "Nome A-Z": (a, b) => a.nome.localeCompare(b.nome),
    "Nome Z-A": (a, b) => b.nome.localeCompare(a.nome),
};

export default function Trilhas() {
    usePageTitle("Trilhas");

    const [orderKey, setOrderKey] = useState<OrderKey>("Nome A-Z");
    const [search, setSearch] = useState("");

    const [trilhas, setTrilhas] = useState<Trilha[]>([]);
    const [carregandoDados, setCarregandoDados] = useState(true);
    const [erroCarregamento, setErroCarregamento] = useState(false);

    useEffect(() => {
        async function loadData() {
            try {
                const data = await db.trilhas.toArray();
                setTrilhas(data);
            } catch (error) {
                console.error("Erro ao carregar trilhas:", error);
                setErroCarregamento(true);
            } finally {
                setCarregandoDados(false);
            }
        }

        loadData();
    }, []);

    const trilhasFiltradas = useMemo(() => {
        const termo = search.trim().toLowerCase();
        return trilhas
            .filter((trilha) => trilha.nome.toLowerCase().includes(termo))
            .sort(ORDER_OPTIONS[orderKey]);
    }, [trilhas, search, orderKey]);

    const temFiltroAtivo = Boolean(search.trim() || orderKey !== "Nome A-Z");
    const limparFiltros = () => {
        setSearch("");
        setOrderKey("Nome A-Z");
    };

    const trilhasList = trilhasFiltradas.map((trilha) => (
        <CardTrilha
            id={trilha.id}
            key={trilha.id}
            trilha={trilha}
        />
    ));

    return (
        <>
            {createPortal(
                <div className="horizontal gap5 filtrosMobile" id="filtros">

                    <div className="pesquisa horizontal">
                        <div className="pesquisaIcon"></div>
                        <input
                            type="text"
                            placeholder="Pesquisar trilha..."
                            aria-label="Pesquisar trilha"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                    </div>

                    <Select
                        options={Object.keys(ORDER_OPTIONS)}
                        onChange={(newValue) => {
                            setOrderKey(newValue as OrderKey);
                        }}
                        value={orderKey}
                        style='none'
                        compacto
                        icon='select'
                    />

                </div>,
                document.body
            )}

            <div className="paddingHeader2"></div>

            <section>
                <div className="conteudo vertical desktopWrap1-2 listagemPage">

                    <div className="vertical gap15 listagemSidebar">
                        <div className="img-fade" id="capivara"></div>
                        <SimpleButton path='../Mapa' type='back' icon='setaBack'>Voltar para o Mapa</SimpleButton>
                        <div className="info vertical gap5">
                            <h1>Trilhas</h1>
                            <p>Compare distância, duração e dificuldade para escolher seu próximo percurso.</p>
                        </div>
                        <div className="card vertical gap15 filtrosDesktop listagemFilterPanel" id="filtros">
                            <div className="listagemFilterHeading">
                                <h2>Filtros</h2>
                                <p>Pesquise pelo nome e organize a lista.</p>
                            </div>
                            <div className="pesquisa center horizontal">
                                <div className="pesquisaIcon"></div>
                                <input
                                    type="text"
                                    placeholder="Pesquisar trilha..."
                                    aria-label="Pesquisar trilha"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                            <div className="horizontal w100 justifyRight gap5">
                                <p>Ordenar:</p>
                                <Select
                                    options={Object.keys(ORDER_OPTIONS)}
                                    onChange={(newValue) => {
                                        setOrderKey(newValue as OrderKey);
                                    }}
                                    value={orderKey}
                                    icon='select'
                                    style='none'
                                />
                            </div>
                        </div>
                    </div>

                    <div className="lista vertical listagemResults">
                        <div className="listagemResultsHeader">
                            <div className="listagemResultsHeading">
                                <span className="listagemEyebrow">Percursos do parque</span>
                                <p className="listagemResultCount" aria-live="polite">
                                    {carregandoDados ? (
                                        "Carregando trilhas..."
                                    ) : erroCarregamento ? (
                                        "Não foi possível carregar"
                                    ) : (
                                        <>
                                            <strong>{trilhasFiltradas.length}</strong>
                                            {trilhasFiltradas.length === 1 ? " trilha encontrada" : " trilhas encontradas"}
                                        </>
                                    )}
                                </p>
                            </div>
                            {temFiltroAtivo && (
                                <SimpleButton tema="light" icon="X" onClick={limparFiltros}>
                                    Limpar filtros
                                </SimpleButton>
                            )}
                        </div>

                        {carregandoDados ? (
                            <div className="listagemState" role="status">Carregando trilhas...</div>
                        ) : erroCarregamento ? (
                            <div className="listagemState listagemEmptyState" role="alert">
                                <h3>Não foi possível carregar as trilhas</h3>
                                <p>Atualize a página para tentar novamente.</p>
                            </div>
                        ) : trilhasFiltradas.length === 0 ? (
                            <div className="listagemState listagemEmptyState">
                                <h3>{trilhas.length === 0 ? "Nenhuma trilha disponível" : "Nenhuma trilha encontrada"}</h3>
                                <p>
                                    {trilhas.length === 0
                                        ? "As trilhas cadastradas aparecerão aqui."
                                        : "Ajuste a busca para ver outros resultados."}
                                </p>
                                {temFiltroAtivo && (
                                    <SimpleButton tema="light" icon="X" onClick={limparFiltros}>
                                        Limpar filtros
                                    </SimpleButton>
                                )}
                            </div>
                        ) : (
                            <div className="listaGrid">
                                {trilhasList}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {createPortal(<div className="paddingFooter"></div>,document.body)}
        </>
    );
}