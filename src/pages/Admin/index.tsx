import SimpleButton from "../../components/ui/buttons/SimpleButton";
import '../_styles/admin.css'
import { useState, useEffect } from "react";
import { supabase } from "../../lib/services/crud";
import ProtectedRoute from "../../components/Protected";

export default function Admin() {
    const [tipoUsuario, setTipoUsuario] = useState<string | null>(null);

    useEffect(() => {
        buscarUsuario();
    }, []);

    async function buscarUsuario() {
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data, error } = await supabase
            .from("usuarios")
            .select("tipo")
            .eq("auth_id", user.id)
            .single();

        if (error) {
            console.error("Erro ao buscar usuário:", error);
            return;
        }

        setTipoUsuario(data.tipo);
    }

    return (
        <ProtectedRoute>
            <div className="paddingHeader"></div>
            <section className="conteudo vertical gap30 desktopWrap1-2" id="adminHome">

                <div className="vertical gap30">
                    <div className="vertical gap5">
                        <h1>Administração do Site</h1>
                        <p>Gerencie os conteúdos do Catálogo Digital PNMJ e mantenha
                             as informações do parque sempre atualizadas.</p>
                    </div>
                </div>

                <div className="vertical gap15">
                    <div className="vertical gap5">
                        <h1>Conteúdo do site:</h1>
                        <p>Gerencie as principais informações disponibilizadas aos visitantes.</p>
                    </div>
                    <div className="gap15 desktopWrap">
                        <div className="card vertical gap15">
                            <div className="vertical gap5">
                                <h2>Trilhas</h2>
                                <p>Cadastre e atualize trilhas, descrições,
                                dificuldade, distância e duração.</p>
                            </div>
                            <SimpleButton path="/admin/trilhas" tema="dark" raio="10">Gerenciar Trilhas</SimpleButton>
                        </div>
                        <div className="card vertical gap15">
                            <div className="vertical gap5">
                                <h2>Pontos de Interesse</h2>
                                <p>Administre os pontos, imagens e conteúdos
                                educativos disponíveis no catálogo.</p>
                            </div>
                            <SimpleButton path="/admin/pontos" tema="dark" raio="10">Gerenciar Pontos de Interesse</SimpleButton>
                        </div>
                        <div className="card vertical gap15">
                            <div className="vertical gap5">
                                <h2>Sobre o Parque</h2>
                                <p>Gerencie as principais informações disponibilizadas aos visitantes.</p>
                            </div>
                            <SimpleButton path="/admin/sobre" tema="dark" raio="10">Gerenciar Informações</SimpleButton>
                        </div>
                        <div className="card vertical gap15">
                            <div className="vertical gap5">
                                <h2>Links úteis</h2>
                                <p>Gerencie os links e referências externas
                                disponibilizados aos visitantes.</p>
                            </div>
                            <SimpleButton path="/admin/links" tema="dark" raio="10">Gerenciar Informações</SimpleButton>
                        </div>
                    
                        {tipoUsuario === "MASTER" && (
                            <div className="card vertical gap15">
                                <div className="vertical gap5">
                                    <h2>Usuários</h2>
                                    <p>Gerencie as contas administrativas e
                                    suas permissões de acesso.</p>
                                </div>
                                <SimpleButton path="/admin/usuario/list" tema="dark" raio="10">Gerenciar Informações</SimpleButton>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </ProtectedRoute>
    );
}