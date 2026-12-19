import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/services/crud";
import ProtectedRoute from "../../../components/Protected";
import "../../_styles/admin.css";
import "../../../style.css";
import SimpleButton from "../../../components/ui/buttons/SimpleButton";
import { icons } from "../../../components/ui/icons";

interface LinksDB {
    id: number;
    created_at: string;
    Instagram: string | null;
    Whatsapp: string | null;
    email: string | null;
}

type EstadoCopiaLink = "copiando" | "copiado" | "erro";

function formatarTelefone(value: string) {
    const numeros = value.replace(/\D/g, "").slice(0, 11);

    if (numeros.length <= 2) {
        return numeros.length > 0
            ? `(${numeros}`
            : "";
    }

    if (numeros.length <= 7) {
        return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
    }

    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

export default function AdminLinks() {
    const [links, setLinks] = useState<LinksDB | null>(null);

    const [instagram, setInstagram] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [email, setEmail] = useState("");

    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);

    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");
    const [feedbackCopia, setFeedbackCopia] = useState<{
        rotulo: string;
        estado: EstadoCopiaLink;
    } | null>(null);

    const carregarLinks = useCallback(async () => {
        setCarregando(true);
        setErro("");

        const { data, error } = await supabase
            .from("links")
            .select("*")
            .order("id", { ascending: true })
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("ERRO AO CARREGAR LINKS:", error);

            setErro(
                `Erro ao carregar os links: ${error.message}`
            );

            setCarregando(false);
            return;
        }

        console.log("REGISTRO LINKS:", data);

        if (data) {
            const registro = data as LinksDB;

            setLinks(registro);

            setInstagram(
                registro.Instagram ?? ""
            );

            setWhatsapp(
                formatarTelefone(registro.Whatsapp ?? "")
            );

            setEmail(
                registro.email ?? ""
            );
        } else {
            setErro(
                "Nenhum registro foi encontrado na tabela links."
            );
        }

        setCarregando(false);
    }, []);

    useEffect(() => {
        void carregarLinks();
    }, [carregarLinks]);

    async function salvarLinks(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setSalvando(true);
        setMensagem("");
        setErro("");

        if (!links) {
            setErro(
                "Não existe nenhum registro para alterar."
            );

            setSalvando(false);
            return;
        }

        const novosDados = {
            Instagram: instagram.trim(),
            Whatsapp: whatsapp.trim(),
            email: email.trim(),
        };

        console.log(
            "TENTANDO ATUALIZAR:",
            novosDados
        );

        console.log(
            "ID DO REGISTRO:",
            links.id
        );

        try {
            const { data, error } = await supabase
                .from("links")
                .update(novosDados)
                .eq("id", links.id)
                .select("*")
                .maybeSingle();

            if (error) {
                console.error(
                    "ERRO AO ATUALIZAR LINKS:",
                    error
                );

                setErro(
                    `Erro ao salvar: ${error.message}`
                );

                setSalvando(false);
                return;
            }

            console.log(
                "RESULTADO DO UPDATE:",
                data
            );

            /*
             * Se não voltou nenhum registro,
             * provavelmente o UPDATE não teve
             * permissão pelo RLS.
             */
            if (!data) {
                setErro(
                    "O Supabase não retornou o registro atualizado. Verifique as políticas RLS da tabela links."
                );

                setSalvando(false);
                return;
            }

            const registroAtualizado =
                data as LinksDB;

            setLinks(registroAtualizado);

            setInstagram(
                registroAtualizado.Instagram ?? ""
            );

            setWhatsapp(
                formatarTelefone(
                    registroAtualizado.Whatsapp ?? ""
                )
);

            setEmail(
                registroAtualizado.email ?? ""
            );

            setMensagem(
                "Links atualizados com sucesso!"
            );
        } catch (error) {
            console.error(
                "ERRO INESPERADO:",
                error
            );

            setErro(
                "Ocorreu um erro inesperado ao salvar."
            );
        } finally {
            setSalvando(false);
        }
    }

    async function copiarLink(rotulo: string, valor: string) {
        setFeedbackCopia({ rotulo, estado: "copiando" });

        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error("A cópia para a área de transferência não está disponível.");
            }

            await navigator.clipboard.writeText(valor.trim());
            setFeedbackCopia({ rotulo, estado: "copiado" });
        } catch (error) {
            console.error(`Erro ao copiar ${rotulo}:`, error);
            setFeedbackCopia({ rotulo, estado: "erro" });
        }
    }

    function renderizarBotaoCopiar(rotulo: string, valor: string) {
        if (!valor.trim()) return null;

        const estado = feedbackCopia?.rotulo === rotulo
            ? feedbackCopia.estado
            : null;
        const copiado = estado === "copiado";
        const erroCopia = estado === "erro";

        return (
            <button
                className={`adminLinksCopyButton${copiado ? " isCopied" : ""}${erroCopia ? " hasCopyError" : ""}`}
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
                onClick={() => void copiarLink(rotulo, valor)}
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
                    {estado === "copiando"
                        ? "Copiando"
                        : copiado
                            ? "Copiado"
                            : erroCopia
                                ? "Falhou"
                                : "Copiar"}
                </span>
            </button>
        );
    }

    if (carregando) {
        return (
            <ProtectedRoute>
                <div className="paddingHeader"></div>

                <section className="conteudo vertical gap30">
                    <h1>Links</h1>

                    <p>
                        Carregando...
                    </p>
                </section>
            </ProtectedRoute>
        );
    }

    return (
        <ProtectedRoute>
            <div className="paddingHeader"/>

            <section className="conteudo desktopWrap1-2 gap30">

                <div className="vertical gap15">
                    <SimpleButton
                        path="/admin/"
                        type="back"
                        icon="setaBack"
                    >
                        Voltar
                    </SimpleButton>
                    <div className="card vertical gap5 adminCard" id="adminSobreCard">
                        <h1>Links do site</h1>
                        <p>
                            Atualize as informações de contato do parque, garantindo que os visitantes
                            possam encontrar e solicitar informações e ajuda.
                        </p>
                    </div>
                </div>

                <div className="vertical gap15 adminLinksMain">
                    <div className="adminLinksPageHeading">
                        <h1>Links cadastrados</h1>
                        <p>Gerencie os canais de contato exibidos aos visitantes do parque.</p>
                    </div>

                    {mensagem && (
                        <div className="card adminLinksFeedback adminLinksFeedbackSuccess" role="status">
                            <p>{mensagem}</p>
                        </div>
                    )}
                    {erro && (
                        <div className="card adminLinksFeedback adminLinksFeedbackError" role="alert">
                            <p>{erro}</p>
                        </div>
                    )}
                    {!links ? (
                        <div className="card adminLinksEmptyState">
                            <p>
                                Nenhum registro encontrado
                                na tabela links.
                            </p>
                        </div>
                    ) : (
                        <form
                            onSubmit={salvarLinks}
                            className="card vertical gap20 adminLinksForm"
                        >
                            <div className="adminLinksFormHeader">
                                <div>
                                    <h2>Canais de contato</h2>
                                    <p>Confira os dados antes de salvar as alterações.</p>
                                </div>
                            </div>

                            <div className="adminLinksFieldGrid">
                                <div className="vertical gap5 adminLinksField">
                                    <label className="adminLinksFieldTitle" htmlFor="instagram">
                                        <svg className="adminLinksIconInstagram" viewBox="0 0 24 24" aria-hidden="true">
                                            <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                                            <circle cx="12" cy="12" r="4" />
                                            <circle className="adminLinksIconDot" cx="17.5" cy="6.5" r=".7" />
                                        </svg>
                                        <span>Instagram</span>
                                    </label>
                                    <p id="instagramHint">Informe o endereço do perfil oficial do parque.</p>
                                    <div className="adminLinksInputRow">
                                        <input
                                            id="instagram"
                                            type="text"
                                            value={instagram}
                                            onChange={(event) => setInstagram(event.target.value)}
                                            placeholder="https://www.instagram.com/..."
                                            aria-describedby="instagramHint"
                                        />
                                        {renderizarBotaoCopiar("Instagram", instagram)}
                                    </div>
                                </div>
                                <div className="vertical gap5 adminLinksField">
                                    <label className="adminLinksFieldTitle" htmlFor="whatsapp">
                                        <svg className="adminLinksIconWhatsapp" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L3.8 20l1.2-4.1a8.2 8.2 0 1 1 15.2-4.2Z" />
                                            <path d="M8.2 7.8c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4 0 .5l-.5.6c-.2.2-.2.4-.1.6.5.9 1.3 1.7 2.2 2.2.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.1-.7 1.5-.5.5-1.2.7-1.9.5-1.7-.4-3.3-1.4-4.5-2.7-1.2-1.3-2-2.7-2.2-3.8-.2-.6.3-1.2.7-1.5Z" />
                                        </svg>
                                        <span>WhatsApp</span>
                                    </label>
                                    <p id="whatsappHint">Número com DDD para contato dos visitantes.</p>
                                    <div className="adminLinksInputRow">
                                        <input
                                            id="whatsapp"
                                            type="tel"
                                            value={whatsapp}
                                            onChange={(event) =>
                                                setWhatsapp(formatarTelefone(event.target.value))
                                            }
                                            placeholder="(12) 99999-9999"
                                            aria-describedby="whatsappHint"
                                        />
                                        {renderizarBotaoCopiar("WhatsApp", whatsapp)}
                                    </div>
                                </div>
                                <div className="vertical gap5 adminLinksField adminLinksFieldWide">
                                    <label className="adminLinksFieldTitle" htmlFor="email">
                                        <svg className="adminLinksIconEmail" viewBox="0 0 24 24" aria-hidden="true">
                                            <rect x="3" y="5" width="18" height="14" rx="2" />
                                            <path d="m4 7 8 6 8-6" />
                                        </svg>
                                        <span>E-mail</span>
                                    </label>
                                    <p id="emailHint">Endereço para dúvidas e solicitações de informação.</p>
                                    <div className="adminLinksInputRow">
                                        <input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(event) => setEmail(event.target.value)}
                                            placeholder="email@exemplo.com"
                                            aria-describedby="emailHint"
                                        />
                                        {renderizarBotaoCopiar("E-mail", email)}
                                    </div>
                                </div>
                            </div>

                            <div className="adminLinksFormActions">
                                <button
                                    className="adminLinksSaveButton"
                                    type="submit"
                                    disabled={salvando}
                                >
                                    <img src={icons.dark.Save} alt="" />
                                    {salvando ? "Salvando..." : "Salvar alterações"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </section>
        </ProtectedRoute>
    );
}