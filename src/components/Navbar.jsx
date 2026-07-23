import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserProvider";
import { confirmarEntregaCompra } from "../helpers/compras";
import { getNotificaciones, marcarNotificacionLeida } from "../helpers/notificaciones";
import Logout from "./Logout";

const Navbar = ({ onOpenMenu }) => {
    const search = useRef(null);
    const notificationsRef = useRef(null);
    const { user } = useContext(UserContext);
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [notificaciones, setNotificaciones] = useState([]);
    const [noLeidas, setNoLeidas] = useState(0);
    const [loadingNotif, setLoadingNotif] = useState(false);

    useEffect(() => {
        if (search.current) {
            search.current.focus();
        }
    }, []);

    const cargarNotificaciones = async () => {
        if (!user) return;
        try {
            const data = await getNotificaciones();
            setNotificaciones(data.notificaciones || []);
            setNoLeidas(data.no_leidas || 0);
        } catch {
            setNotificaciones([]);
            setNoLeidas(0);
        }
    };

    useEffect(() => {
        cargarNotificaciones();
        if (!user?.id) return undefined;

        const interval = window.setInterval(cargarNotificaciones, 20000);
        const handleVisibility = () => {
            if (document.visibilityState === "visible") cargarNotificaciones();
        };

        document.addEventListener("visibilitychange", handleVisibility);

        return () => {
            window.clearInterval(interval);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [user?.id]);

    useEffect(() => {
        if (!open) return undefined;

        const handlePointerDown = (event) => {
            if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
        };
    }, [open]);

    const abrirNotificaciones = async () => {
        setOpen((actual) => !actual);
        if (!open) await cargarNotificaciones();
    };

    const abrirDestino = async (notificacion) => {
        setLoadingNotif(true);
        try {
            await marcarNotificacionLeida(notificacion.id);
            if (notificacion.data?.accion === "recibir" && notificacion.data?.compra_id) {
                const data = await confirmarEntregaCompra(notificacion.data.compra_id);
                navigate(`/recetas/${data.compra?.receta_id || notificacion.data.receta_id}`);
            } else if (notificacion.data?.url) {
                navigate(notificacion.data.url);
            }
            setOpen(false);
            await cargarNotificaciones();
        } catch {
            if (notificacion.data?.url) navigate(notificacion.data.url);
        } finally {
            setLoadingNotif(false);
        }
    };

    return (
        <header className="app-navbar">
            <div className="app-navbar-brand-wrap">
                <button
                    type="button"
                    className="app-navbar-menu"
                    aria-label="Abrir menu"
                    onClick={onOpenMenu}
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>

                <Link to="/" className="app-navbar-brand">
                    <span>C</span>
                    <div>
                        <strong>ChefIA</strong>
                        <small>Panel de recetas</small>
                    </div>
                </Link>
            </div>

            <label className="app-navbar-search">
                <span>Buscar receta</span>
                <input type="search" ref={search} placeholder="Nombre, categoria..." />
                <button type="button">Buscar</button>
            </label>

            <nav className="app-navbar-user">
                <div className="app-navbar-notifications" ref={notificationsRef}>
                    <button
                        type="button"
                        className={`app-navbar-bell ${noLeidas > 0 ? "has-unread" : ""}`}
                        aria-label="Abrir notificaciones"
                        onClick={abrirNotificaciones}
                    >
                        <span>!</span>
                        {noLeidas > 0 && <b>{noLeidas}</b>}
                    </button>

                    {open && (
                        <div className="app-navbar-notification-panel">
                            <header>
                                <strong>Notificaciones</strong>
                                <button type="button" onClick={() => setOpen(false)}>x</button>
                            </header>

                            {notificaciones.length === 0 ? (
                                <p className="app-navbar-notification-empty">No tienes avisos nuevos.</p>
                            ) : (
                                <div className="app-navbar-notification-list">
                                    {notificaciones.map((notificacion) => (
                                        <button
                                            type="button"
                                            key={notificacion.id}
                                            className={notificacion.leida_at ? "" : "unread"}
                                            onClick={() => abrirDestino(notificacion)}
                                            disabled={loadingNotif}
                                        >
                                            <span>{notificacion.leida_at ? " " : "Nuevo"}</span>
                                            <strong>{notificacion.titulo}</strong>
                                            <small>{notificacion.mensaje}</small>
                                            {notificacion.data?.accion === "recibir" && <em>Recibir receta</em>}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <Link to="/perfil" className="app-navbar-profile">
                    <span>{user?.name?.charAt(0)?.toUpperCase() || "U"}</span>
                    <strong>{user?.name || "Usuario"}</strong>
                </Link>
                <Logout estilo="app-navbar-logout" />
            </nav>
        </header>
    );
};

export default Navbar;
