import '../_styles/admin.css'
import { useState, useEffect } from "react";
import { supabase } from "../../lib/services/crud";
import ProtectedRoute from "../../components/Protected";
import { TextSkeleton } from "../../components/ui/PageSkeleton";
import { Link } from "react-router-dom";
import { icons } from "../../components/ui/icons";

interface ResumoAdmin {
    trilhas: number;
    pontosInteresse: number;
    espacosParque: number;
    sobre: number;
    links: number;
    descricaoParque: string | null;
    canaisContato: string[];
    contatos: ResumoLinksDB | null;
}

interface ResumoSobreDB {
    descricao: string | null;
}

interface ResumoLinksDB {
    Instagram: string | null;
    Whatsapp: string | null;
    email: string | null;
}

type ChaveIndicadorResumo = "trilhas" | "pontosInteresse" | "espacosParque" | "sobre" | "links";

interface IndicadorResumo {
    titulo: string;
    chave: ChaveIndicadorResumo;
    descricao: string;
    rota: string;
}

type EstadoCopia = "copiando" | "copiado" | "erro";

const indicadoresResumo: IndicadorResumo[] = [
    { titulo: "Trilhas", chave: "trilhas", descricao: "registros cadastrados", rota: "/admin/trilhas" },
    { titulo: "Pontos de interesse", chave: "pontosInteresse", descricao: "registros cadastrados", rota: "/admin/pontos" },
    { titulo: "Espaços do parque", chave: "espacosParque", descricao: "registros cadastrados", rota: "/admin/sobre" },
    { titulo: "Informações do parque", chave: "sobre", descricao: "cadastro principal do parque", rota: "/admin/sobre" },
    { titulo: "Contatos do parque", chave: "links", descricao: "canais preenchidos", rota: "/admin/links" },
];

const indicadoresPrincipais = indicadoresResumo.filter(
    ({ chave }) => chave !== "sobre" && chave !== "links"
);
const indicadoresDetalhados = indicadoresResumo.filter(
    ({ chave }) => chave === "sobre" || chave === "links"
);

export default function Admin() {
    const [resumo, setResumo] = useState<ResumoAdmin | null>(null);
    const [carregandoResumo, setCarregandoResumo] = useState(true);
    const [erroResumo, setErroResumo] = useState<string | null>(null);
    const [errosDetalhes, setErrosDetalhes] = useState({ sobre: false, links: false });
    const [feedbackCopia, setFeedbackCopia] = useState<{ rotulo: string; estado: EstadoCopia } | null>(null);

    useEffect(() => {
        carregarResumo();
    }, []);

    async function carregarResumo() {
        setCarregandoResumo(true);
        setErroResumo(null);
        setErrosDetalhes({ sobre: false, links: false });

        try {
            const resultadosContagem = await Promise.all([
                supabase.from("trilhas").select("id", { count: "exact", head: true }),
                supabase.from("pontos_interesse").select("id", { count: "exact", head: true }),
                supabase.from("espacos_parque").select("id", { count: "exact", head: true }),
                supabase.from("sobre").select("id", { count: "exact", head: true }),
            ]);

            const erroContagem = resultadosContagem.find((resultado) => resultado.error)?.error;
            if (erroContagem) throw erroContagem;

            const [resultadoSobre, resultadoLinks] = await Promise.allSettled([
                supabase.from("sobre").select("descricao")
                    .order("id", { ascending: true })
                    .limit(1)
                    .maybeSingle(),
                supabase.from("links").select("Instagram, Whatsapp, email")
                    .order("id", { ascending: true })
                    .limit(1)
                    .maybeSingle(),
            ]);

            const erroSobre = resultadoSobre.status === "rejected"
                ? resultadoSobre.reason
                : resultadoSobre.value.error;
            const erroLinks = resultadoLinks.status === "rejected"
                ? resultadoLinks.reason
                : resultadoLinks.value.error;
            if (erroSobre) {
                console.error("Erro ao carregar detalhes das informações do parque:", erroSobre);
            }
            if (erroLinks) {
                console.error("Erro ao carregar canais de contato:", erroLinks);
            }

            setErrosDetalhes({
                sobre: Boolean(erroSobre),
                links: Boolean(erroLinks),
            });

            const sobre = resultadoSobre.status === "fulfilled" && !resultadoSobre.value.error
                ? resultadoSobre.value.data as ResumoSobreDB | null
                : null;
            const links = resultadoLinks.status === "fulfilled" && !resultadoLinks.value.error
                ? resultadoLinks.value.data as ResumoLinksDB | null
                : null;
            const canaisContato = [
                { nome: "Instagram", valor: links?.Instagram },
                { nome: "WhatsApp", valor: links?.Whatsapp },
                { nome: "E-mail", valor: links?.email },
            ]
                .filter(({ valor }) => Boolean(valor?.trim()))
                .map(({ nome }) => nome);

            setResumo({
                trilhas: resultadosContagem[0].count ?? 0,
                pontosInteresse: resultadosContagem[1].count ?? 0,
                espacosParque: resultadosContagem[2].count ?? 0,
                sobre: resultadosContagem[3].count ?? 0,
                links: canaisContato.length,
                descricaoParque: sobre?.descricao?.trim() || null,
                canaisContato,
                contatos: links,
            });
        } catch (error) {
            console.error("Erro ao carregar resumo do painel:", error);
            setErroResumo("Não foi possível carregar o resumo dos dados cadastrados.");
        } finally {
            setCarregandoResumo(false);
        }
    }

    async function copiarContato(rotulo: string, valor: string) {
        setFeedbackCopia({ rotulo, estado: "copiando" });

        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error("A cópia para a área de transferência não está disponível neste navegador.");
            }

            await navigator.clipboard.writeText(valor);
            setFeedbackCopia({ rotulo, estado: "copiado" });
        } catch (error) {
            console.error(`Erro ao copiar ${rotulo}:`, error);
            setFeedbackCopia({ rotulo, estado: "erro" });
        }
    }

    function renderizarCard({ titulo, chave, descricao, rota }: IndicadorResumo) {
        const detalhado = chave === "sobre" || chave === "links";
        const contatos = [
            { rotulo: "E-mail", valor: resumo?.contatos?.email?.trim() ?? "" },
            { rotulo: "WhatsApp", valor: resumo?.contatos?.Whatsapp?.trim() ?? "" },
            { rotulo: "Instagram", valor: resumo?.contatos?.Instagram?.trim() ?? "" },
        ];

        return (
            <article
                className={`card vertical gap5 adminSummaryCard${detalhado ? " adminSummaryCardDetailed" : ""}`}
                key={chave}
            >
                <Link
                    className="adminSummaryCardLink"
                    to={rota}
                    aria-label={`Abrir ${titulo}`}
                />
                <div className="adminSummaryCardHeading">
                    <h2>{titulo}</h2>
                    <img src={icons.light.Right} alt="" aria-hidden="true" />
                </div>
                <p className="adminSummaryCount" aria-live="polite">
                    {carregandoResumo ? (
                        <TextSkeleton lines={1} />
                    ) : chave === "links" && errosDetalhes.links ? (
                        "—"
                    ) : (
                        resumo?.[chave] ?? 0
                    )}
                </p>
                <p>{descricao}</p>
                {chave === "sobre" && (
                    <p className="adminSummaryDetail adminSummaryParkDescription">
                        {carregandoResumo ? (
                            <TextSkeleton lines={2} />
                        ) : errosDetalhes.sobre ? (
                            "Não foi possível carregar os detalhes do parque"
                        ) : (
                            resumo?.descricaoParque || "Descrição do parque não cadastrada"
                        )}
                    </p>
                )}
                {chave === "links" && (
                    <>
                        {carregandoResumo ? (
                            <TextSkeleton lines={3} />
                        ) : errosDetalhes.links ? (
                            <p className="adminSummaryDetail">Não foi possível carregar os canais</p>
                        ) : (
                            <div className="adminSummaryContacts">
                                {contatos.map(({ rotulo, valor }) => {
                                    const estado = feedbackCopia?.rotulo === rotulo
                                        ? feedbackCopia.estado
                                        : null;
                                    const copiado = estado === "copiado";
                                    const erroCopia = estado === "erro";

                                    return (
                                        <div className="adminSummaryContactRow" key={rotulo}>
                                            <div className="adminSummaryContactValue">
                                                <span>{rotulo}</span>
                                                <span title={valor || undefined}>
                                                    {valor || "Não cadastrado"}
                                                </span>
                                            </div>
                                            {valor && (
                                            <button
                                                className={`adminSummaryCopyButton${copiado ? " isCopied" : ""}${erroCopia ? " hasCopyError" : ""}`}
                                                type="button"
                                                disabled={estado === "copiando"}
                                                aria-live="polite"
                                                aria-label={
                                                    copiado
                                                        ? `${rotulo} copiado`
                                                        : erroCopia
                                                            ? `Não foi possível copiar ${rotulo}. Tente novamente.`
                                                            : `Copiar ${rotulo}`
                                                }
                                                onClick={() => void copiarContato(rotulo, valor)}
                                            >
                                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                                    {copiado ? (
                                                        <path d="m5 12 4 4L19 6" />
                                                    ) : (
                                                        <>
                                                            <rect x="8" y="8" width="13" height="13" rx="2" />
                                                            <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
                                                        </>
                                                    )}
                                                </svg>
                                                <span>
                                                    {estado === "copiando" ? "Copiando" : copiado ? "Copiado" : erroCopia ? "Falhou" : "Copiar"}
                                                </span>
                                            </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </article>
        );
    }

    return (
        <ProtectedRoute>
            <div className="paddingHeader"></div>
            <section className="conteudo vertical gap30 desktopWrap1-2" id="adminHome">
                <div className="vertical gap15">
                    <div className="vertical gap5">
                        <h1>Resumo do banco de dados</h1>
                        <p>Visão geral dos conteúdos cadastrados no catálogo e nas informações do parque.</p>
                    </div>
                    {erroResumo ? (
                        <div className="card" role="alert">
                            <p>{erroResumo}</p>
                        </div>
                    ) : (
                        <div className="adminSummaryGroups">
                            <div className="adminSummaryGrid adminSummaryGridPrimary">
                                {indicadoresPrincipais.map(renderizarCard)}
                            </div>
                            <div className="adminSummaryGrid adminSummaryGridDetailed">
                                {indicadoresDetalhados.map(renderizarCard)}
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </ProtectedRoute>
    );
}