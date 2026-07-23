import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { UserContext } from "../context/UserProvider";

const Sidebar = () => {
    const { user } = useContext(UserContext);
    const esAdmin = user?.role === "admin";

    const linkClass = ({ isActive }) =>
        `app-sidebar-link ${isActive ? "active" : ""}`;

    const LinkContent = ({ icon, label }) => (
        <>
            <span className="app-sidebar-icon">{icon}</span>
            <span className="app-sidebar-label">{label}</span>
        </>
    );

    return (
        <aside className="app-sidebar">
            <div className="app-sidebar-heading">
                <span>Menu</span>
                <strong>{esAdmin ? "Administrador" : "Usuario"}</strong>
            </div>

            <ul className="app-sidebar-list">
                {esAdmin && (
                    <li>
                        <NavLink to="/dashboard" className={linkClass}>
                            <LinkContent icon="D" label="Dashboard" />
                        </NavLink>
                    </li>
                )}

                {esAdmin && (
                    <li>
                        <NavLink to="/perfil" className={linkClass}>
                            <LinkContent icon="P" label="Perfil" />
                        </NavLink>
                    </li>
                )}

                <li>
                    <NavLink to="/recetas" className={linkClass}>
                        <LinkContent icon="R" label="Recetas" />
                    </NavLink>
                </li>

                <li>
                    <NavLink to="/mis-recetas" className={linkClass}>
                        <LinkContent icon="T" label="Tus recetas" />
                    </NavLink>
                </li>

                <li>
                    <NavLink to="/favoritos" className={linkClass}>
                        <LinkContent icon="M" label="Me encanta" />
                    </NavLink>
                </li>

                <li>
                    <NavLink to="/mis-compras" className={linkClass}>
                        <LinkContent icon="$" label="Tus compras" />
                    </NavLink>
                </li>

                {esAdmin && (
                    <>
                        <li>
                            <NavLink to="/categorias" className={linkClass}>
                                <LinkContent icon="C" label="Categorias" />
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/usuarios" className={linkClass}>
                                <LinkContent icon="U" label="Usuarios" />
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/ventas" className={linkClass}>
                                <LinkContent icon="V" label="Ventas" />
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/pedidos" className={linkClass}>
                                <LinkContent icon="P" label="Pedidos" />
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/resenas" className={linkClass}>
                                <LinkContent icon="E" label="Reseñas" />
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/reportes" className={linkClass}>
                                <LinkContent icon="I" label="Reportes" />
                            </NavLink>
                        </li>
                    </>
                )}
            </ul>
        </aside>
    );
};

export default Sidebar;
