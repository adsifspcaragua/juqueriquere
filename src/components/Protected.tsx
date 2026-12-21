import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "../lib/services/crud";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    async function verificar() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setLogado(!!session);
      setLoading(false);
    }

    void verificar();
  }, []);

  if (loading) return null;

  if (!logado) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}