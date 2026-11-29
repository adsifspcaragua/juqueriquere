import type Trilha from '../../pages/Trilhas/TrilhaInfo.tsx';
import SimpleButton from '../../components/ui/buttons/SimpleButton.tsx';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/services/crud';
import { db, type PontoInteresseDB } from '../../lib/dexie.ts';
import { useNavigate, useLocation } from 'react-router-dom';
import '../styles/Menu.css';

import { logout } from '../../lib/auth';
import { solicitarPersistencia } from '../../utils/InstallPrompt.tsx';

// Tipagem do evento de instalação do PWA
interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface menuProps {
    ativo: boolean;
    onChoice: () => void;
}

export default function Menu({ ativo, onChoice }: menuProps) {
    /* Começo da Função Instalar App */
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isStandalone, setIsStandalone] = useState<boolean>(false);

    useEffect(() => {
        // Verifica se o aplicativo já está rodando instalado (modo Standalone)
        const isInstalled = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
        setIsStandalone(!!isInstalled);

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault(); // Impede o prompt automático do navegador
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };

        const handleAppInstalled = () => {
            setDeferredPrompt(null);
            setIsStandalone(true);
            console.log('App instalado com sucesso');
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;

        // Fecha o banner PWA antes do prompt
        window.dispatchEvent(new CustomEvent('fecharBannerPWA'));

        // Exibe o prompt de instalação nativo
        await deferredPrompt.prompt();

        const { outcome } = await deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            console.log('Usuário aceitou a instalação');
            solicitarPersistencia();
        } else {
            console.log('Usuário recusou a instalação');
        }

        setDeferredPrompt(null);
    };

    /* Fim da Função Instalar App */

    /* Restante do Menu */
    const [trilhas, setTrilhas] = useState<Trilha[]>([]);
    const [pontos, setPontos] = useState<PontoInteresseDB[]>([]);

    useEffect(() => {
        async function loadData() {
            const data = (await db.trilhas.toArray()).slice(0, 5);
            const pontos = (await db.pontos_interesse.toArray()).slice(0, 5);
            if (data) setTrilhas(data as Trilha[]);
            if (pontos) setPontos(pontos);
        }

        loadData();
    }, []);

    const [trilhasShow, setTrilhasShow] = useState(false);
    const [pontosShow, setPontosShow] = useState(false);

    const [user, setUser] = useState<any>(null);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => {
            setUser(data.user);
        });

        const { data: listener } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setUser(session?.user ?? null);
            }
        );

        return () => {
            listener.subscription.unsubscribe();
        };
    }, []);

    async function handleLogout() {
        await logout();

        if (location.pathname.startsWith('/admin')) {
            navigate('/admin/login');
        }

        onChoice();
    }

    function closeMenu() {
        setTrilhasShow(false);
        setPontosShow(false);
        onChoice();
    }

    return (
        <div
            className={`menuOverlay ${ativo ? 'open' : ''}`}
            onClick={closeMenu}
        >
            <div
                className={`menuWeb ${ativo ? 'open' : ''}`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="menuLista vertical gap15">
                    <h1>Menu</h1>

                    {/* INSTALAR APP - Exibe apenas se o prompt estiver disponível e o app não estiver instalado */}
                    {!isStandalone && deferredPrompt && (
                        <div className="menuLinks">
                            <SimpleButton raio='0' icon='download' onClick={handleInstallClick}>
                                Instalar o app
                            </SimpleButton>
                        </div>
                    )}

                    {/* BOTÕES BÁSICOS */}
                    <div className="menuLinks">
                        <SimpleButton path='/' raio='0' onClick={closeMenu}>Início</SimpleButton>
                        <SimpleButton path='/Mapa' raio='0' onClick={closeMenu}>Mapa</SimpleButton>
                        <SimpleButton path='/sobre' raio='0' onClick={closeMenu}>Sobre o parque</SimpleButton>
                    </div>

                    {/* TRILHAS */}
                    <div className="menuLinks">
                        <div className='MenuGroup'>
                            <SimpleButton
                                icon="none"
                                raio="0"
                                onClick={() => setTrilhasShow(!trilhasShow)}
                            >
                                Trilhas
                                <div className={`arrow ${trilhasShow ? 'open' : ''}`}></div>
                            </SimpleButton>

                            <div className={`children ${trilhasShow ? 'open' : ''}`}>
                                {trilhas.slice(0, 5).map((trilha) => (
                                    <SimpleButton
                                        key={trilha.nome + "option"}
                                        raio="0"
                                        path={`/trilha/${trilha.id}`}
                                        onClick={closeMenu}
                                    >
                                        {trilha.nome}
                                    </SimpleButton>
                                ))}
                                <SimpleButton
                                    raio="0"
                                    path='/trilhas'
                                    onClick={closeMenu}
                                >
                                    <b>Ver todas as Trilhas</b>
                                </SimpleButton>
                            </div>
                        </div>

                        {/* PONTOS */}
                        <div className='MenuGroup'>
                            <SimpleButton
                                icon="none"
                                raio="0"
                                onClick={() => setPontosShow(!pontosShow)}
                            >
                                Pontos
                                <div className={`arrow ${pontosShow ? 'open' : ''}`}></div>
                            </SimpleButton>

                            <div className={`children ${pontosShow ? 'open' : ''}`}>
                                {pontos.map((ponto, index) => (
                                    <SimpleButton
                                        key={`${ponto.nome}-${index}`}
                                        raio="0"
                                        path={`/trilha/${ponto.trilha_id}/ponto/${encodeURIComponent(ponto.id)}`}
                                        onClick={closeMenu}
                                    >
                                        {ponto.nome}
                                    </SimpleButton>
                                ))}
                                <SimpleButton
                                    raio="0"
                                    path='/pontos'
                                    onClick={closeMenu}
                                >
                                    <b>Ver todos os Pontos</b>
                                </SimpleButton>
                            </div>
                        </div>
                    </div>

                    <div className="menuLinks">
                        <SimpleButton path='/desenvolvimento' raio='0' onClick={closeMenu}>Sobre o projeto</SimpleButton>
                    </div>

                    <div className="menuLinks">
                        {/* ADMIN / LOGOUT */}
                        {user ? (
                            <div className='MenuGroup'>
                                <SimpleButton path='/admin' raio='0'>
                                    Administração do Site
                                </SimpleButton>
                                <SimpleButton raio="0" onClick={handleLogout}>
                                    Logout
                                </SimpleButton>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
}