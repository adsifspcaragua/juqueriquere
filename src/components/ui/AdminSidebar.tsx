import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { getCurrentUserProfile, logout, type LoggedUserProfile } from "../../lib/auth";
import defaultPfp from "../../assets/avatar.jpg";
import "../styles/AdminSidebar.css";

interface AdminSidebarProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export default function AdminSidebar({ open, onToggle, onClose }: AdminSidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isPainel = location.pathname === "/admin";
  const [usuario, setUsuario] = useState<LoggedUserProfile | null>(null);

  useEffect(() => {
    void getCurrentUserProfile().then(setUsuario);
  }, []);

  async function handleLogout() {
    await logout();
    navigate("/admin/login");
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `adminSidebarLink${isActive ? " active" : ""}`;

  return (
    <>
      <button
        type="button"
        className={`adminSidebarBackdrop${open ? " open" : ""}`}
        aria-label="Fechar menu administrativo"
        onClick={onClose}
      />

      <aside className={`adminSidebar${open ? " open" : ""}${isPainel ? " adminSidebarPainel" : ""}`}>
        <nav className="adminSidebarGroups" aria-label="Menu administrativo">
          <div className="adminSidebarGroup">
            <NavLink to="/admin" end className={linkClass} onClick={onClose}>
              <span className="adminSidebarIcon" aria-hidden="true">⌂</span>
              <span>Painel</span>
            </NavLink>
          </div>

          <div className="adminSidebarGroup">
            <NavLink to="/admin/trilhas" className={linkClass} onClick={onClose}>
              <span className="adminSidebarIcon" aria-hidden="true">↗</span>
              <span>Trilhas</span>
            </NavLink>
            <NavLink to="/admin/pontos" className={linkClass} onClick={onClose}>
              <span className="adminSidebarIcon" aria-hidden="true">●</span>
              <span>Pontos</span>
            </NavLink>
          </div>

          <div className="adminSidebarGroup">
            <NavLink to="/admin/sobre" className={linkClass} onClick={onClose}>
              <span className="adminSidebarIcon" aria-hidden="true">i</span>
              <span>Sobre</span>
            </NavLink>
            <NavLink to="/admin/links" className={linkClass} onClick={onClose}>
              <span className="adminSidebarIcon" aria-hidden="true">↗</span>
              <span>Links</span>
            </NavLink>
          </div>

          {usuario?.tipo === "MASTER" && (
            <div className="adminSidebarGroup">
              <NavLink to="/admin/usuario/list" className={linkClass} onClick={onClose}>
                <span className="adminSidebarIcon" aria-hidden="true">♙</span>
                <span>Usuários</span>
              </NavLink>
            </div>
          )}
        </nav>

        <div className="adminSidebarProfile">
          <NavLink
            to="/admin/minha-conta"
            className="adminSidebarProfileLink"
            onClick={onClose}
          >
            <img src={usuario?.foto_url || defaultPfp} alt="" />
            <div>
              <strong>{usuario?.name || "Minha conta"}</strong>
              {usuario?.tipo && <small>{usuario.tipo}</small>}
            </div>
          </NavLink>
          <button
            type="button"
            className="adminSidebarLogout"
            aria-label="Sair"
            title="Sair"
            onClick={() => void handleLogout()}
          >
            ↪
          </button>
        </div>
      </aside>

      <button
        type="button"
        className="adminSidebarToggle"
        aria-label="Abrir menu administrativo"
        aria-expanded={open}
        onClick={onToggle}
      >
        ☰
      </button>
    </>
  );
}
