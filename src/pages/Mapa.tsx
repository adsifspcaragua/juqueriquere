import { useEffect, useRef, useState } from 'react';
import { usePageTitle } from "../lib/hooks/usePageTitle.ts";

import { db, type PontoInteresseDB } from "../lib/dexie.ts";
import type Trilha from './Trilhas/TrilhaInfo.tsx';
import CardTrilha from '../components/ui/CardTrilha.tsx';
import CardPonto from '../components/ui/CardPonto.tsx';
//import TrilhasMap from '../components/ui/TrilhasMap.tsx';
import ParkMap from '../components/ui/Map/Map.tsx';

import DraggableCarousel from '../components/ui/DraggableCarousel.tsx';
import './_styles/explorar.css';
import SimpleButton from '../components/ui/buttons/SimpleButton.tsx';

import { AnimatePresence, motion } from "framer-motion";

export default function Explorar() {
    usePageTitle("Mapa");

    const [trilhas, setTrilhas] = useState<Trilha[]>([]);
    const [pontosDados, setPontosDados] = useState<PontoInteresseDB[]>();
    const [pontosSize, setPontosSize] = useState<number[]>([0, 0]);
    const [carregandoPontos, setCarregandoPontos] = useState(false);
    const pontosCache = useRef(new Map<number, { pontos: PontoInteresseDB[]; total: number }>());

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
        const trilhaId = trilhaSelecionada;

        async function carregarPontos() {
            setPontosDados([]);
            setPontosSize([0, 0]);
            if (trilhaId === undefined) {
                setCarregandoPontos(false);
                return;
            }

            const cached = pontosCache.current.get(trilhaId);
            if (cached) {
                setPontosDados(cached.pontos);
                setPontosSize([cached.pontos.length, cached.total]);
                setCarregandoPontos(false);
                return;
            }

            setCarregandoPontos(true);

            try {
                const query = db.pontos_interesse
                    .where('trilha_id')
                    .equals(Number(trilhaId));
                const [lengthPontos, pontos] = await Promise.all([
                    query.count(),
                    query.limit(4).toArray(),
                ]);

                pontosCache.current.set(trilhaId, {
                    pontos,
                    total: lengthPontos,
                });

                if (active) {
                    setPontosDados(pontos);
                    setPontosSize([pontos.length, lengthPontos]);
                }
            } catch (error) {
                if (active) {
                    console.error("Erro ao carregar pontos da trilha selecionada:", error);
                }
            } finally {
                if (active) setCarregandoPontos(false);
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
                    hidden: { opacity: 0, y: 8 },
                    visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.18 },
                    },
                    exit: {
                        opacity: 0,
                        y: -6,
                        transition: { duration: 0.1 },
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
                        <ParkMap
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
                        <div className="mapaTrilhasCarousel">
                            <DraggableCarousel
                                items={trilhasList}
                                activeId={trilhaSelecionada}
                                onChange={(id) => setTrilhaSelecionada(Number(id))}
                            />
                        </div>
                    </div>
                    <div className="vertical gap15">
                        <div className="vertical gap15">
                            <h3>Pontos de interesse nesta trilha:</h3>
                                <AnimatePresence mode="popLayout" initial={false}>
                                    {carregandoPontos ? (
                                        <motion.p
                                            key={`carregando-${trilhaSelecionada}`}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            aria-live="polite"
                                        >
                                            Carregando pontos de interesse...
                                        </motion.p>
                                    ) : pontosSize[0] > 0 ? (
                                        <motion.div
                                            key={trilhaSelecionada}
                                            className="vertical gap15"
                                            initial="hidden"
                                            animate="visible"
                                            exit="exit"
                                            variants={{
                                                hidden: { opacity: 0 },
                                                visible: { opacity: 1 },
                                                exit: {
                                                    opacity: 0,
                                                    transition: { duration: 0.1 },
                                                },
                                            }}
                                        >
                                            <motion.div
                                                className="listaGrid"
                                                id="pontosList"
                                                variants={{
                                                    hidden: {},
                                                    visible: {
                                                        transition: {
                                                            staggerChildren: 0.025,
                                                        },
                                                    },
                                                    exit: {
                                                        transition: {
                                                            staggerChildren: 0.015,
                                                            staggerDirection: -1,
                                                        },
                                                    },
                                                }}
                                            >
                                                {pontos}
                                            </motion.div>
                                            <p>Exibindo {pontosSize[0]} de {pontosSize[1]} pontos de interesse</p>
                                        </motion.div>
                                    ) : (
                                        <motion.h3
                                            key={`vazio-${trilhaSelecionada}`}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                        >
                                            Por enquanto, não temos nenhum ponto de interesse nessa trilha :(
                                        </motion.h3>
                                    )}
                                </AnimatePresence>
                        </div>
                        <SimpleButton path={`/pontos?trilha=${trilhaSelecionada}`}>Todos os Pontos de Interesse</SimpleButton>
                    </div>
                </div>
            </section>
        </>
    );
}