import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/services/crud";
import AdminSidebar from "./AdminSidebar";
import PageSkeleton from "./ui/PageSkeleton";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [loading, setLoading] = useState(true);
    const [logado, setLogado] = useState(false);

    useEffect(() => {
        let mounted = true;

        const { data: listener } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                if (!mounted) return;
                setLogado(Boolean(session));
                setLoading(false);
            }
        );

        void supabase.auth.getSession().then(({ data, error }) => {
            if (!mounted) return;

            if (error) {
                console.error("Erro ao verificar sessão administrativa:", error);
                setLogado(false);
            } else {
                setLogado(Boolean(data.session));
            }

            setLoading(false);
        });

        return () => {
            mounted = false;
            listener.subscription.unsubscribe();
        };
    }, []);

    if (loading) return <PageSkeleton />;
    if (!logado) return <Navigate to="/admin/login" replace />;

    return (
        <div className="adminPageLayout desktopWrap1-2 gap30">
            <AdminSidebar />
            {children}
        </div>
    );
}
