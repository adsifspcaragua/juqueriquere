import { useEffect, useState } from 'react';
import { usePageTitle } from "../lib/hooks/usePageTitle.ts";

import { db, type PontoInteresseDB } from "../lib/dexie.ts";
import type Trilha from './Trilhas/TrilhaInfo.tsx';
import CardTrilha from '../components/ui/CardTrilha.tsx';
import CardPonto from '../components/ui/CardPonto.tsx';
//import TrilhasMap from '../components/ui/TrilhasMap.tsx';
import Map from '../components/ui/Map/Map.tsx';

import DraggableCarousel from '../components/ui/DraggableCarousel.tsx';
import './_styles/explorar.css';
import SimpleButton from '../components/ui/buttons/SimpleButton.tsx';

import { AnimatePresence, motion } from "framer-motion";

export default function Explorar() {
    usePageTitle("Mapa");

    const [trilhas, setTrilhas] = useState<Trilha[]>([]);
    const [pontosDados, setPontosDados] = useState<PontoInteresseDB[]>();
    const [pontosSize, setPontosSize] = useState<number[]>([0, 0]);

    const [trilhaSelecionada, setTrilhaSelecionada] = useState<number | undefined>(undefined);

    useEffect(() => {
        async function loadData() {
            const data = await db.trilhas.toArray();
            setTrilhas(data);

            if (data.length > 0) {
                setTrilhaSelecionada(data[0].id);
            }

        }

        loadData();
    }, []);

    useEffect(() => {
        let active = true;

        async function carregarPontos() {
            setPontosDados([]);
            setPontosSize([0, 0]);
            if (trilhaSelecionada === undefined) return;

            try {
                const query = db.pontos_interesse
                    .where('trilha_id')
                    .equals(Number(trilhaSelecionada));
                const [lengthPontos, pontos] = await Promise.all([
                    query.count(),
                    query.limit(4).toArray(),
                ]);

                if (active) {
                    setPontosDados(pontos);
                    setPontosSize([pontos.length, lengthPontos]);
                }
            } catch (error) {
                if (active) {
                    console.error("Erro ao carregar pontos da trilha selecionada:", error);
                }
            }
        }

        carregarPontos();

        return () => {
            active = false;
        };
    }, [trilhaSelecionada]);

    const trilhaAtual =
        trilhas.find((t) => t.id === trilhaSelecionada) ?? trilhas[0];

    if (!trilhaAtual) {
        return (
            <>
                <div className="paddingHeader"></div>
                <section className="conteudo">
                    <p>Nenhuma trilha cadastrada.</p>
                </section>
            </>
        );
    }
    const highlightIds = [
        trilhaAtual.id,
        ...(trilhaAtual.ramais ? trilhaAtual.ramais.map(r => r.id) : [])
    ];

    const trilhasList = trilhas.map((trilha) => (
        <CardTrilha
            id={trilha.id}
            key={trilha.id}
            trilha={trilha}
        />
    ));

    const pontos = 
        pontosDados?.map((ponto) => (
                                            <motion.div
                                                key={ponto.id}
                                                variants={{
                                                    hidden: {
                                                        opacity: 0,
                                                        y: 15,
                                                    },
                                                    visible: {
                                                        opacity: 1,
                                                        y: 0,
                                                        transition: {
                                                            duration: 0.25,
                                                        },
                                                    },
                                                    exit: {
                                                        opacity: 0,
                                                        y: -10,
                                                        transition: {
                                                            duration: 0.15,
                                                        },
                                                    },
                                                }}
                                            >
                                                <CardPonto
                                                    ponto={ponto}
                                                    trilhaId={trilhaAtual.id}
                                                />
                                            </motion.div>
                                        ));

    // const pontosList = (pontosDados ?? []).map((ponto, index) => (
    //     <CardPonto
    //         key={index}
    //         ponto={ponto}
    //         trilhaId={trilhaAtual.id}
    //     />
    // ));

    return (
        <>
            <div className="paddingHeader"></div>
            <section className="conteudo vertical gap30 desktopWrap">

                <div className="vertical gap15">
                    <h1>Mapa geral do Parque</h1>
                    <div className="mapa">
                        {/* Repasse o array de IDs (trilha + ramais) e garanta que o onClick atualize o estado da trilha principal */}
                        <Map
                            highlight={highlightIds}
                            onClick={(trailId) => setTrilhaSelecionada(trailId)}
                        />
                    </div>
                </div>

                <div className="vertical gap15">
                    <div className="vertical gap15">
                        <div className="horizontal justify center">
                            <h1>Trilhas</h1>
                            <SimpleButton path='/trilhas' tema='none'>Todas as Trilhas</SimpleButton>
                        </div>
                        <DraggableCarousel
                            items={trilhasList}
                            activeId={trilhaSelecionada}
                            onChange={(id) => setTrilhaSelecionada(Number(id))}
                        />
                    </div>
                    <div className="vertical gap15">
                        <div className="vertical gap15">
                            <h3>Pontos de interesse nesta trilha:</h3>
                                <AnimatePresence mode="wait">
                                    
                                        {pontosSize[0] > 0 ? 
                                            <>
                                            <motion.div
                                            key={trilhaSelecionada}
                                            className="listaGrid"
                                            id="pontosList"
                                            initial="hidden"
                                            animate="visible"
                                            exit="exit"
                                            variants={{
                                                hidden: {},
                                                visible: {
                                                    transition: {
                                                        staggerChildren: 0.06,
                                                    },
                                                },
                                                exit: {
                                                    transition: {
                                                        staggerChildren: 0.03,
                                                        staggerDirection: -1,
                                                    },
                                                },
                                            }}
                                        >
                                            {pontos}
                                        </motion.div>
                                        <p>Exibindo {pontosSize[0]} de {pontosSize[1]} pontos de interesse</p>
                                        </>
                                        : 
                                        <>
                                            <h3>Por enquanto, não temos nenhum ponto de interesse nessa trilha :(</h3>
                                        </>
                                        }
                                </AnimatePresence>
                        </div>
                        <SimpleButton path={`/pontos?trilha=${trilhaSelecionada}`}>Todos os Pontos de Interesse</SimpleButton>
                    </div>
                </div>
            </section>
        </>
    );
}