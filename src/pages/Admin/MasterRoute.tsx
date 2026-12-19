import { useCallback, useEffect, useState } from "react";
import {
  Navigate,
  Outlet
} from "react-router-dom";

import { supabase } from "../../lib/services/crud";
import PageSkeleton from "../../components/ui/PageSkeleton";

export default function MasterRoute() {
  const [carregando, setCarregando] = useState(true);
  const [autorizado, setAutorizado] = useState(false);

  const verificarMaster = useCallback(async () => {
    try {
      const {
        data: { user },
        error: erroUsuario,
      } = await supabase.auth.getUser();

      if (erroUsuario) {
        console.error("Erro ao verificar usuário MASTER:", erroUsuario);
        return;
      }

      if (!user) return;

      const { data, error } = await supabase
        .from("usuarios")
        .select("tipo")
        .eq("auth_id", user.id)
        .single();

      if (error) {
        console.error("Erro ao verificar permissão MASTER:", error);
        return;
      }

      setAutorizado(data?.tipo === "MASTER");
    } catch (error) {
      console.error("Erro ao verificar permissão MASTER:", error);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void verificarMaster();
  }, [verificarMaster]);

  if (carregando) {
    return <PageSkeleton/>;
  }

  if (!autorizado) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}