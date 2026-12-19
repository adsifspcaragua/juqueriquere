import { useEffect } from "react";
import {
  sincronizarConteudoPublico,
  sincronizarImagens,
  sincronizarPontos,
  sincronizarTrilhas,
} from "../services/sync";

export function useSync() {
  useEffect(() => {
    async function run() {
      if (!navigator.onLine) return;

      try {
        await Promise.all([
          sincronizarTrilhas(),
          sincronizarPontos(),
          sincronizarConteudoPublico(),
        ]);
        //await sincronizarImagens();
      } catch (err) {
        console.error("Erro na sincronização:", err);
      }
    }

    run();

    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, []);
}

export function useSyncImages() {
  useEffect(() => {
    async function run() {
      if (!navigator.onLine) return;

      try {
        await sincronizarImagens();
      } 
      catch (err) {
        console.error("Erro na sincronização de imagens:", err);
      }
    } 
    run();
  }, []);
}