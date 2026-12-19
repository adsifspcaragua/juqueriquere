import { useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/services/crud";

import { login } from "../../lib/auth";

import SimpleButton from "../../components/ui/buttons/SimpleButton";

import LogoDark from "../../assets/logoDark.webp";
import User from "../../assets/icons/User.webp";
import Lock from "../../assets/icons/Lock.webp";

export default function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [entrando, setEntrando] = useState(false);
    const [erroLogin, setErroLogin] = useState("");

    async function fazerLogin() {
        if (entrando) return;

        setEntrando(true);
        setErroLogin("");

        try {
            const { error } = await login(email, senha);

            if (error) {
                console.error("Erro ao entrar com e-mail e senha:", error);
                setErroLogin("Login inválido.");
                return;
            }

            navigate("/admin");
        } catch (error) {
            console.error("Erro ao entrar com e-mail e senha:", error);
            setErroLogin("Não foi possível concluir o login. Tente novamente.");
        } finally {
            setEntrando(false);
        }
    }

    async function entrarComChaveAcesso() {
        if (entrando) return;

        setEntrando(true);
        setErroLogin("");

        try {
            const { error } = await supabase.auth.signInWithPasskey();

            if (error) {
                console.error("Erro ao entrar com chave de acesso:", error);
                setErroLogin(
                    `Não foi possível entrar com a chave de acesso. ${error.message}`
                );
                return;
            }

            navigate("/admin");
        } catch (error) {
            console.error("Erro ao entrar com chave de acesso:", error);

            if (error instanceof Error && ["AbortError", "NotAllowedError"].includes(error.name)) {
                setErroLogin("A solicitação da chave de acesso foi cancelada.");
            } else {
                setErroLogin(
                    "Não foi possível usar a chave de acesso. Verifique se o recurso está habilitado no Supabase."
                );
            }
        } finally {
            setEntrando(false);
        }
    }

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            fazerLogin();
        }
    };



    return (
            <div className="desktopWrap3">
                <div></div>

                <section className="vertical gap15" id="loginPage">

                    <div className="paddingHeader"></div>

                    <SimpleButton
                        type="back"
                        icon="setaBack"
                        path="/"
                    >
                        Voltar para Início
                    </SimpleButton>

                    <div className="card vertical center">

                        <img
                            src={LogoDark}
                            alt="Logo"
                            className="logo"
                        />

                        <div className="linhaPontilhadaDark"></div>

                        <div className="vertical gap5">
                            <h2>Administração do Site</h2>

                            <p>
                                Faça login para administrar o sistema.
                            </p>
                        </div>

                        <div className="btnFull">
                            <button
                                type="button"
                                onClick={entrarComChaveAcesso}
                                disabled={entrando}
                            >
                                {entrando ? "Aguardando autenticação..." : "Entrar com chave de acesso"}
                            </button>
                        </div>

                        <p>Ou entre com e-mail e senha:</p>

                        <div className="campoLogin horizontal center">
                            <img src={User} alt="" />

                            <input
                                type="email"
                                placeholder="Email"
                                value={email}
                                disabled={entrando}
                                onChange={(e) => setEmail(e.target.value)}
                                onKeyDown={handleKeyDown} // Adicionado aqui
                            />
                        </div>

                        <div className="campoLogin horizontal center">
                            <img src={Lock} alt="" />

                            <input
                                type="password"
                                placeholder="Senha"
                                value={senha}
                                disabled={entrando}
                                onChange={(e) => setSenha(e.target.value)}
                                onKeyDown={handleKeyDown} // Adicionado aqui
                            />
                        </div>

                        <div className="btnFull">
                            <button
                                type="button"
                                onClick={fazerLogin}
                                disabled={entrando}
                            >
                                {entrando ? "Entrando..." : "Entrar"}
                            </button>
                        </div>

                        {erroLogin && <p role="alert">{erroLogin}</p>}

                    </div>
                </section>

                <div></div>
            </div>
    );
}