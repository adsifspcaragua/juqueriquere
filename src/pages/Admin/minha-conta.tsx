import { useEffect, useState } from "react";
import { supabase } from "../../lib/services/crud";
import SimpleButton from "../../components/ui/buttons/SimpleButton";
import '../_styles/admin.css';
import ProtectedRoute from "../../components/Protected";
import { logout } from '../../lib/auth';
import { useNavigate } from 'react-router-dom';
import defaultPfp from '../../assets/avatar.jpg';
import PageSkeleton from "../../components/ui/PageSkeleton";

interface Usuario {
    id: number;
    name: string;
    login: string;
    tipo: string;
    foto_url?: string | null;
}

type ChaveAcesso = NonNullable<
    Awaited<ReturnType<typeof supabase.auth.passkey.list>>["data"]
>[number];

function mensagemErroChaveAcesso(error: unknown, acao: string) {
    if (error instanceof Error && ["AbortError", "NotAllowedError"].includes(error.name)) {
        return "A solicitação foi cancelada no dispositivo.";
    }

    const detalhe = error instanceof Error && error.message ? ` ${error.message}` : "";
    return `Não foi possível ${acao}.${detalhe}`;
}

export default function MinhaConta() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [usuario, setUsuario] = useState<Usuario | null>(null);
    const [chavesAcesso, setChavesAcesso] = useState<ChaveAcesso[]>([]);
    const [carregandoChaves, setCarregandoChaves] = useState(true);
    const [listaChavesCarregada, setListaChavesCarregada] = useState(false);
    const [acaoChave, setAcaoChave] = useState<string | null>(null);
    const [erroChaves, setErroChaves] = useState("");
    const [sucessoChaves, setSucessoChaves] = useState("");
    const [chaveEmEdicao, setChaveEmEdicao] = useState<string | null>(null);
    const [nomeChave, setNomeChave] = useState("");

    useEffect(() => {
        carregarDadosUsuario();
        carregarChavesAcesso();
    }, []);

    async function carregarDadosUsuario() {
        setLoading(true);
        try {
            const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

            if (authError || !authUser) {
                throw new Error("Usuário não autenticado");
            }

            const { data, error } = await supabase
                .from("usuarios")
                .select("id, name, login, tipo, foto_url")
                .eq("auth_id", authUser.id)
                .single();

            if (error) throw error;

            setUsuario(data);
        } catch (err) {
            console.error("Erro ao carregar dados da conta:", err);
        } finally {
            setLoading(false);
        }
    }

    async function carregarChavesAcesso() {
        setCarregandoChaves(true);
        setErroChaves("");

        try {
            const { data, error } = await supabase.auth.passkey.list();

            if (error) {
                console.error("Erro ao carregar chaves de acesso:", error);
                setErroChaves(mensagemErroChaveAcesso(error, "carregar as chaves de acesso"));
                return;
            }

            setChavesAcesso(data);
            setListaChavesCarregada(true);
        } catch (error) {
            console.error("Erro ao carregar chaves de acesso:", error);
            setErroChaves(mensagemErroChaveAcesso(error, "carregar as chaves de acesso"));
        } finally {
            setCarregandoChaves(false);
        }
    }

    async function cadastrarChaveAcesso() {
        if (acaoChave) return;

        setAcaoChave("cadastrar");
        setErroChaves("");
        setSucessoChaves("");

        try {
            const { data, error } = await supabase.auth.registerPasskey();

            if (error) throw error;
            if (!data) throw new Error("O Supabase não retornou os dados da chave.");

            setChavesAcesso((chavesAtuais) => [...chavesAtuais, data]);
            setSucessoChaves("Chave de acesso cadastrada com sucesso.");
        } catch (error) {
            console.error("Erro ao cadastrar chave de acesso:", error);
            setErroChaves(mensagemErroChaveAcesso(error, "cadastrar a chave de acesso"));
        } finally {
            setAcaoChave(null);
        }
    }

    function iniciarEdicaoChave(chave: ChaveAcesso) {
        setErroChaves("");
        setSucessoChaves("");
        setChaveEmEdicao(chave.id);
        setNomeChave(chave.friendly_name || "");
    }

    async function salvarNomeChave(chaveId: string) {
        const nome = nomeChave.trim();
        if (!nome) {
            setErroChaves("Informe um nome para a chave de acesso.");
            return;
        }
        if (acaoChave) return;

        setAcaoChave(chaveId);
        setErroChaves("");
        setSucessoChaves("");

        try {
            const { data, error } = await supabase.auth.passkey.update({
                passkeyId: chaveId,
                friendlyName: nome,
            });

            if (error) throw error;
            if (!data) throw new Error("O Supabase não retornou os dados atualizados.");

            setChavesAcesso((chavesAtuais) =>
                chavesAtuais.map((chave) => chave.id === chaveId ? data : chave)
            );
            setChaveEmEdicao(null);
            setSucessoChaves("Nome da chave de acesso atualizado.");
        } catch (error) {
            console.error("Erro ao renomear chave de acesso:", error);
            setErroChaves(mensagemErroChaveAcesso(error, "renomear a chave de acesso"));
        } finally {
            setAcaoChave(null);
        }
    }

    async function removerChaveAcesso(chave: ChaveAcesso) {
        const nome = chave.friendly_name || "Chave de acesso";
        if (!window.confirm(`Remover "${nome}"? Essa chave não poderá mais ser usada para entrar.`)) {
            return;
        }
        if (acaoChave) return;

        setAcaoChave(chave.id);
        setErroChaves("");
        setSucessoChaves("");

        try {
            const { error } = await supabase.auth.passkey.delete({
                passkeyId: chave.id,
            });

            if (error) throw error;

            setChavesAcesso((chavesAtuais) =>
                chavesAtuais.filter((item) => item.id !== chave.id)
            );
            setChaveEmEdicao(null);
            setSucessoChaves("Chave de acesso removida.");
        } catch (error) {
            console.error("Erro ao remover chave de acesso:", error);
            setErroChaves(mensagemErroChaveAcesso(error, "remover a chave de acesso"));
        } finally {
            setAcaoChave(null);
        }
    }

    async function handleLogout() {
        await logout();
        navigate('/admin/login');
    }

    return (
        <ProtectedRoute>
            <div className="paddingHeader"></div>
            <section className="conteudo vertical gap30 desktopWrap1-2" id="minhaConta">
                {loading ? (
                    <>
                        <SimpleButton type="back" icon="setaBack" path="/admin">
                            Voltar para o Painel
                        </SimpleButton>
                        <PageSkeleton type="map" />
                    </>
                ) : !usuario ? (
                    <>
                        <SimpleButton type="back" icon="setaBack" path="/admin">
                            Voltar para o Painel
                        </SimpleButton>
                        <p>Não foi possível carregar os dados da sua conta.</p>
                    </>
                ) : (
                    <>
                        <div className="vertical gap15 ">
                            <SimpleButton type="back" icon="setaBack" path="/admin">
                                Voltar para o Painel
                            </SimpleButton>
                            
                            <div className="vertical gap5">
                                <h1>Minha Conta</h1>
                                <p>Visualize suas informações de perfil e credenciais de acesso ao painel de administração.</p>
                            </div>

                            <div className="vertical card userCard gap15">
                                <div className="horizontal center gap15">
                                    <img src={usuario.foto_url || defaultPfp} className="userImg" alt="Foto de perfil do usuário" />
                                    <div className="vertical">
                                        <h2>{usuario.name}</h2>
                                        <p>{usuario.tipo}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="vertical gap30">
                            <div className="card vertical gap15 btnFull">
                                <h4>Informações Pessoais:</h4>
                                <div className="vertical gap5">
                                    <h5>Nome:</h5>
                                    <p>{usuario.name}</p>
                                </div>
                                <div className="vertical gap5">
                                    <h5>E-mail (Login):</h5>
                                    <p>{usuario.login}</p>
                                </div>
                                <div className="vertical gap5">
                                    <h5>Nível de Permissão:</h5>
                                    <p>{usuario.tipo}</p>
                                </div>
                                <SimpleButton path={`/admin/usuario/editar/${usuario.id}`} tema="dark" raio="10">
                                        Editar Minha Conta
                                </SimpleButton>
                            </div>

                            <div className="card vertical gap15">
                                <h4>Chaves de acesso:</h4>
                                <p>
                                    Cadastre uma chave para entrar usando a autenticação do seu dispositivo,
                                    como biometria, PIN ou uma chave de segurança.
                                </p>

                                {erroChaves && (
                                    <p className="accountPasskeyFeedback accountPasskeyFeedbackError" role="alert">
                                        {erroChaves}
                                    </p>
                                )}
                                {sucessoChaves && (
                                    <p className="accountPasskeyFeedback accountPasskeyFeedbackSuccess" role="status">
                                        {sucessoChaves}
                                    </p>
                                )}

                                <button
                                    type="button"
                                    className="btn-dark"
                                    onClick={cadastrarChaveAcesso}
                                    disabled={Boolean(acaoChave) || carregandoChaves}
                                >
                                    {acaoChave === "cadastrar" ? "Aguardando dispositivo..." : "Cadastrar chave de acesso"}
                                </button>

                                {carregandoChaves ? (
                                    <p role="status">Carregando chaves de acesso...</p>
                                ) : chavesAcesso.length === 0 ? (
                                    listaChavesCarregada && <p>Nenhuma chave de acesso cadastrada.</p>
                                ) : (
                                    <div className="vertical gap15">
                                        {chavesAcesso.map((chave) => (
                                            <div className="vertical accountPasskeyItem" key={chave.id}>
                                                {chaveEmEdicao === chave.id ? (
                                                    <form
                                                        className="vertical gap10"
                                                        onSubmit={(event) => {
                                                            event.preventDefault();
                                                            void salvarNomeChave(chave.id);
                                                        }}
                                                    >
                                                        <label htmlFor={`nome-chave-${chave.id}`}>Nome da chave</label>
                                                        <input
                                                            id={`nome-chave-${chave.id}`}
                                                            className="accountPasskeyInput"
                                                            type="text"
                                                            value={nomeChave}
                                                            maxLength={120}
                                                            onChange={(event) => setNomeChave(event.target.value)}
                                                            disabled={acaoChave === chave.id}
                                                            required
                                                        />
                                                        <div className="accountPasskeyActions">
                                                            <button
                                                                type="submit"
                                                                className="btn-dark"
                                                                disabled={Boolean(acaoChave)}
                                                            >
                                                                {acaoChave === chave.id ? "Salvando..." : "Salvar nome"}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn-light"
                                                                onClick={() => setChaveEmEdicao(null)}
                                                                disabled={Boolean(acaoChave)}
                                                            >
                                                                Cancelar
                                                            </button>
                                                        </div>
                                                    </form>
                                                ) : (
                                                    <>
                                                        <div className="vertical gap5">
                                                            <h5>{chave.friendly_name || "Chave de acesso"}</h5>
                                                            <p>
                                                                Cadastrada em {new Date(chave.created_at).toLocaleDateString("pt-BR")}
                                                            </p>
                                                            {chave.last_used_at && (
                                                                <p>
                                                                    Último uso: {new Date(chave.last_used_at).toLocaleDateString("pt-BR")}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="accountPasskeyActions">
                                                            <button
                                                                type="button"
                                                                className="btn-light"
                                                                onClick={() => iniciarEdicaoChave(chave)}
                                                                disabled={Boolean(acaoChave)}
                                                            >
                                                                Renomear
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn-red"
                                                                onClick={() => removerChaveAcesso(chave)}
                                                                disabled={Boolean(acaoChave)}
                                                            >
                                                                {acaoChave === chave.id ? "Removendo..." : "Remover"}
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Encerramento de Sessão */}
                            <div className="card vertical gap15 btnFull">
                                <h4>Sessão:</h4>
                                <p>Deseja encerrar sua sessão atual neste dispositivo?</p>
                                <div>
                                    <SimpleButton tema="red" raio="10" onClick={handleLogout}>
                                        Sair da minha conta
                                    </SimpleButton>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </ProtectedRoute>
    );
}