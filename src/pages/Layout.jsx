import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import AsistenteChat from "../components/AsistenteChat";
import Logout from "../components/Logout";
import { NavLink, Outlet } from "react-router-dom";
import { useContext, useRef, useState } from "react";
import { UserContext } from "../context/UserProvider";
import "./Layout.css";

const Layout = () => {
    const { user } = useContext(UserContext);
    const mainRef = useRef(null);
    const lastScroll = useRef(0);
    const [chromeHidden, setChromeHidden] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const esAdmin = user?.role === "admin";

    const handleScroll = () => {
        const top = mainRef.current?.scrollTop || 0;
        const delta = top - lastScroll.current;

        if (top > 90 && delta > 8) {
            setChromeHidden(true);
        }

        if (delta < -8 || top < 35) {
            setChromeHidden(false);
        }

        lastScroll.current = top;
    };

    const menuLinks = [
        ...(esAdmin ? [{ to: "/dashboard", label: "Dashboard", icon: "D" }] : []),
        ...(esAdmin ? [{ to: "/perfil", label: "Perfil", icon: "P" }] : []),
        { to: "/recetas", label: "Recetas", icon: "R" },
        { to: "/mis-recetas", label: "Tus recetas", icon: "T" },
        { to: "/favoritos", label: "Me encanta", icon: "M" },
        { to: "/mis-compras", label: "Tus compras", icon: "$" },
        ...(esAdmin
            ? [
                { to: "/categorias", label: "Categorias", icon: "C" },
                { to: "/usuarios", label: "Usuarios", icon: "U" },
                { to: "/ventas", label: "Ventas", icon: "V" },
                { to: "/pedidos", label: "Pedidos", icon: "P" },
                { to: "/resenas", label: "Reseñas", icon: "E" },
                { to: "/reportes", label: "Reportes", icon: "I" },
            ]
            : []),
    ];

    return (
        <div className={`app-shell ${chromeHidden ? "mobile-chrome-hidden" : ""}`}>
            <Navbar onOpenMenu={() => setMenuOpen(true)} />

            <div className={`app-mobile-drawer ${menuOpen ? "open" : ""}`} aria-hidden={!menuOpen}>
                <button
                    type="button"
                    className="app-mobile-drawer-backdrop"
                    aria-label="Cerrar menu"
                    onClick={() => setMenuOpen(false)}
                />
                <aside className="app-mobile-drawer-panel">
                    <button
                        type="button"
                        className="app-mobile-drawer-close"
                        aria-label="Cerrar menu"
                        onClick={() => setMenuOpen(false)}
                    >
                        x
                    </button>

                    <div className="app-mobile-drawer-profile">
                        <span>{user?.name?.charAt(0)?.toUpperCase() || "U"}</span>
                        <div>
                            <strong>{user?.name || "Usuario"}</strong>
                            <small>{esAdmin ? "Administrador" : "Usuario ChefIA"}</small>
                        </div>
                    </div>

                    <div className="app-mobile-drawer-grid">
                        {menuLinks.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) => `app-mobile-drawer-link ${isActive ? "active" : ""}`}
                                onClick={() => setMenuOpen(false)}
                            >
                                <span>{link.icon}</span>
                                {link.label}
                            </NavLink>
                        ))}
                    </div>

                    <Logout estilo="app-mobile-drawer-logout" />
                </aside>
            </div>

            <div className="app-shell-body">
                <Sidebar />

                <main className="app-shell-main" ref={mainRef} onScroll={handleScroll}>
                    <Outlet />
                </main>
            </div>
            <AsistenteChat />
        </div>
    );
}

export default Layout;
