import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useLocation, useNavigate } from "react-router-dom";
import defaultPfp from "../assets/avatar.jpg";
import { logout } from "../lib/auth";
import { supabase } from "../lib/services/crud";
import SimpleButton from "./ui/buttons/SimpleButton";
import { TextSkeleton } from "./ui/PageSkeleton";
import "./styles/AdminLayout.css";

interface PerfilUsuario {
    tipo: string;
    name: string;
    foto_url: string | null;
    login: string;
}

export default function AdminSidebar() {
    const [user, setUser] = useState<User | null>(null);
    const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
    const [menuAberto, setMenuAberto] = useState(false);
    const sidebarRef = useRef<HTMLElement | null>(null);
    const menuButtonRef = useRef<HTMLButtonElement | null>(null);
    const location = useLocation();
    const navigate = useNavigate();
    const rota = location.pathname.replace(/\/+$/, "");
    const classeEspacador =
        rota === "/admin/trilhas" || rota === "/admin/pontos"
            ? "paddingHeader2"
            : "paddingHeader";
    const rotaCorrespondente = (base: string) =>
        rota === base || rota.startsWith(`${base}/`);

    useEffect(() => {
        if (!menuAberto) return;

        function fecharAoClicarFora(event: PointerEvent) {
            if (event.target instanceof Node && !sidebarRef.current?.contains(event.target)) {
                setMenuAberto(false);
            }
        }

        function fecharAoPressionarEscape(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            setMenuAberto(false);
            menuButtonRef.current?.focus();
        }

        document.addEventListener("pointerdown", fecharAoClicarFora);
        document.addEventListener("keydown", fecharAoPressionarEscape);

        return () => {
            document.removeEventListener("pointerdown", fecharAoClicarFora);
            document.removeEventListener("keydown", fecharAoPressionarEscape);
        };
    }, [menuAberto]);

    useEffect(() => {
        let mounted = true;

        async function carregarPerfil(authId: string) {
            const { data, error } = await supabase
                .from("usuarios")
                .select("tipo, name, foto_url, login")
                .eq("auth_id", authId)
                .single();

            if (error) {
                console.error("Erro ao buscar usuário:", error);
                return;
            }

            if (mounted) setPerfil(data);
        }

        async function carregarUsuario() {
            const { data, error } = await supabase.auth.getUser();

            if (error) {
                console.error("Erro ao verificar usuário autenticado:", error);
                return;
            }

            if (!mounted) return;

            setUser(data.user);
            if (data.user) {
                void carregarPerfil(data.user.id);
            }
        }

        void carregarUsuario();

        const { data: listener } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                if (!mounted) return;

                const authenticatedUser = session?.user ?? null;
                setUser(authenticatedUser);

                if (authenticatedUser) {
                    setPerfil(null);
                    void carregarPerfil(authenticatedUser.id);
                } else {
                    setPerfil(null);
                }
            }
        );

        return () => {
            mounted = false;
            listener.subscription.unsubscribe();
        };
    }, []);

    async function handleLogout() {
        await logout();
        navigate("/admin/login");
    }

    return (
        <aside className="adminSidebar" ref={sidebarRef}>
            <div className={classeEspacador} aria-hidden="true" />
            <button
                ref={menuButtonRef}
                className="adminSidebarToggle"
                type="button"
                aria-expanded={menuAberto}
                aria-controls="adminSidebarContent"
                onClick={() => setMenuAberto((aberto) => !aberto)}
            >
                <span>Menu administrativo</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    {menuAberto ? (
                        <path d="m6 6 12 12M18 6 6 18" />
                    ) : (
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    )}
                </svg>
            </button>
            <div
                className={`card vertical gap15 adminSidebarContent${menuAberto ? " isOpen" : ""}`}
                id="adminSidebarContent"
            >
                <div className="adminSidebarIntro">
                    <h2>Administração do Site</h2>
                    <p>
                        Gerencie os conteúdos do Catálogo Digital PNMJ e mantenha
                        as informações do parque sempre atualizadas.
                    </p>
                </div>

                <div className="vertical gap10 adminSidebarSection">
                    <h3>Navegação</h3>
                    <nav
                        className="vertical gap5 adminSidebarNav"
                        aria-label="Páginas administrativas"
                        onClick={() => setMenuAberto(false)}
                    >
                        <SimpleButton path="/admin/" tema="light" icon="Home" raio="10" active={rota === "/admin"}>
                            Dashboard
                        </SimpleButton>
                        <SimpleButton path="/admin/trilhas" tema="light" icon="Explorar" raio="10" active={rotaCorrespondente("/admin/trilhas")}>
                            Trilhas
                        </SimpleButton>
                        <SimpleButton path="/admin/pontos" tema="light" icon="QR" raio="10" active={rotaCorrespondente("/admin/pontos")}>
                            Pontos de interesse
                        </SimpleButton>
                        <SimpleButton path="/admin/sobre" tema="light" icon="Sobre" raio="10" active={rotaCorrespondente("/admin/sobre")}>
                            Sobre o parque
                        </SimpleButton>
                        <SimpleButton path="/admin/links" tema="light" icon="share" raio="10" active={rotaCorrespondente("/admin/links")}>
                            Links úteis
                        </SimpleButton>
                        {perfil?.tipo === "MASTER" && (
                            <SimpleButton path="/admin/usuario/list" tema="light" icon="User" raio="10" active={rotaCorrespondente("/admin/usuario")}>
                                Usuários
                            </SimpleButton>
                        )}
                    </nav>
                </div>

                <div className="vertical adminSidebarSection">
                    <h3>Opções da conta</h3>
                    <div className="adminAccountProfile">
                        <div className="adminAccountHeader">
                            <img
                                src={perfil?.foto_url || defaultPfp}
                                alt="Foto do usuário"
                                className="userImg adminAccountAvatar"
                            />
                            <div className="adminAccountDetails">
                                <div className="adminAccountIdentity">
                                    <h2 className="adminAccountName">
                                        {perfil?.name || <TextSkeleton lines={1} />}
                                    </h2>
                                    <p className="adminAccountRole">
                                        {perfil?.tipo || <TextSkeleton lines={1} />}
                                    </p>
                                </div>
                                <p className="adminAccountLogin">
                                    {perfil?.login || <TextSkeleton lines={1} />}
                                </p>
                            </div>
                        </div>
                        <div className="adminAccountActions">
                            <SimpleButton
                                path="/admin/minha-conta"
                                tema="light"
                                icon="User"
                                raio="10"
                                active={rotaCorrespondente("/admin/minha-conta")}
                                onClick={() => setMenuAberto(false)}
                            >
                                Gerenciar conta
                            </SimpleButton>
                            {user && (
                                <SimpleButton
                                    tema="red"
                                    icon="logout"
                                    raio="10"
                                    onClick={() => {
                                        setMenuAberto(false);
                                        void handleLogout();
                                    }}
                                >
                                    Sair
                                </SimpleButton>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </aside>
    );
}
