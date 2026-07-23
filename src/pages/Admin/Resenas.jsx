import { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import { getReporteResenas } from "../../helpers/resenas";
import "./Resenas.css";

const estrellas = (valor = 0) => "★".repeat(Math.round(valor)) + "☆".repeat(5 - Math.round(valor));

const Resenas = () => {
    const [reporte, setReporte] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const cargar = async () => {
            try {
                setReporte(await getReporteResenas());
            } catch (err) {
                setError(err.message || "No se pudieron cargar las reseñas.");
            } finally {
                setLoading(false);
            }
        };

        cargar();
    }, []);

    if (loading) return <Loading message="Cargando reseñas" />;

    const resumen = reporte?.resumen || {};
    const mejores = reporte?.mejores || [];
    const peores = reporte?.peores || [];
    const resenas = reporte?.resenas || [];

    return (
        <section className="admin-crud-page resenas-page">
            <div className="admin-crud-hero">
                <div>
                    <span>Reseñas</span>
                    <h1>Calidad de recetas</h1>
                    <p>Revisa calificaciones, comentarios buenos y malos, ventas y satisfaccion por receta.</p>
                </div>
            </div>

            <div className="admin-crud-metrics">
                <article>
                    <span>Promedio</span>
                    <strong>{Number(resumen.promedio_general || 0).toFixed(1)}</strong>
                    <small>{estrellas(resumen.promedio_general)}</small>
                </article>
                <article>
                    <span>Total</span>
                    <strong>{resumen.total_resenas || 0}</strong>
                    <small>reseñas registradas</small>
                </article>
                <article>
                    <span>Buenas</span>
                    <strong>{resumen.buenas || 0}</strong>
                    <small>4 a 5 estrellas</small>
                </article>
                <article>
                    <span>Malas</span>
                    <strong>{resumen.malas || 0}</strong>
                    <small>1 a 2 estrellas</small>
                </article>
            </div>

            {error && <div className="admin-crud-alert">{error}</div>}

            <div className="resenas-grid">
                <article className="admin-crud-panel">
                    <div className="admin-crud-panel-head">
                        <div>
                            <span>Top</span>
                            <h2>Mejores calificadas</h2>
                        </div>
                    </div>
                    <div className="resenas-ranking">
                        {mejores.length === 0 ? (
                            <p className="admin-crud-empty">Aun no hay reseñas.</p>
                        ) : mejores.map((receta, index) => (
                            <div key={receta.id}>
                                <span>{index + 1}</span>
                                <div>
                                    <strong>{receta.titulo}</strong>
                                    <small>{receta.total_resenas} reseñas · {receta.total_ventas} ventas</small>
                                </div>
                                <b>{Number(receta.promedio || 0).toFixed(1)}</b>
                            </div>
                        ))}
                    </div>
                </article>

                <article className="admin-crud-panel">
                    <div className="admin-crud-panel-head">
                        <div>
                            <span>Atencion</span>
                            <h2>Peores calificadas</h2>
                        </div>
                    </div>
                    <div className="resenas-ranking">
                        {peores.length === 0 ? (
                            <p className="admin-crud-empty">Aun no hay reseñas.</p>
                        ) : peores.map((receta, index) => (
                            <div key={receta.id}>
                                <span>{index + 1}</span>
                                <div>
                                    <strong>{receta.titulo}</strong>
                                    <small>{receta.total_resenas} reseñas · {receta.total_ventas} ventas</small>
                                </div>
                                <b>{Number(receta.promedio || 0).toFixed(1)}</b>
                            </div>
                        ))}
                    </div>
                </article>
            </div>

            <article className="admin-crud-panel resenas-list-panel">
                <div className="admin-crud-panel-head">
                    <div>
                        <span>Detalle</span>
                        <h2>Comentarios de usuarios</h2>
                    </div>
                </div>
                <div className="resenas-list">
                    {resenas.length === 0 ? (
                        <p className="admin-crud-empty">Aun no hay comentarios de reseñas.</p>
                    ) : resenas.map((resena) => (
                        <article key={resena.id}>
                            <div>
                                <span>{estrellas(resena.calificacion)}</span>
                                <h3>{resena.receta?.titulo || "Receta eliminada"}</h3>
                                <small>{resena.usuario?.name || "Usuario"} · {resena.calificacion}/5</small>
                            </div>
                            <p>{resena.comentario || "Sin comentario escrito."}</p>
                        </article>
                    ))}
                </div>
            </article>
        </section>
    );
};

export default Resenas;
