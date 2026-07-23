import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Loading from "../../components/Loading";
import { confirmarEntregaCompra, getCompras } from "../../helpers/compras";
import { imagenFallback, recetaImagen } from "../../helpers/images";
import { crearResena } from "../../helpers/resenas";
import "./MisCompras.css";

const dinero = (valor) =>
    Number(valor || 0).toLocaleString("es-MX", {
        style: "currency",
        currency: "MXN",
    });

const fecha = (valor) =>
    new Date(valor).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const estadoTexto = {
    pendiente_pago: "Pendiente de pago",
    pagado: "Pagado",
    enviado: "Enviado",
    entregado: "Entregado",
    cancelado: "Cancelado",
    eliminado: "Eliminado",
};

const MisCompras = () => {
    const navigate = useNavigate();
    const [compras, setCompras] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(null);
    const [resenas, setResenas] = useState({});

    useEffect(() => {
        const cargarCompras = async () => {
            try {
                const data = await getCompras();
                setCompras(Array.isArray(data) ? data : []);
            } catch (err) {
                setError(err.message || "No pude cargar tus compras.");
            } finally {
                setLoading(false);
            }
        };

        cargarCompras();
    }, []);

    const total = useMemo(
        () => compras
            .filter((compra) => ["pagado", "enviado", "entregado"].includes(compra.estado))
            .reduce((sum, compra) => sum + Number(compra.precio_pagado || 0), 0),
        [compras],
    );

    const confirmarEntrega = async (compraId) => {
        setSaving(compraId);
        setError("");
        try {
            const data = await confirmarEntregaCompra(compraId);
            setCompras((prev) => prev.map((compra) => compra.id === compraId ? data.compra : compra));
            navigate(`/recetas/${data.compra.receta_id}`);
        } catch (err) {
            setError(err.message || "No se pudo confirmar la entrega.");
        } finally {
            setSaving(null);
        }
    };

    const guardarResena = async (compra) => {
        const actual = resenas[compra.id] || {};
        if (!actual.calificacion) {
            setError("Selecciona una calificacion de 1 a 5 estrellas.");
            return;
        }

        setSaving(`resena-${compra.id}`);
        setError("");
        try {
            const resena = await crearResena({
                receta_id: compra.receta_id,
                calificacion: actual.calificacion,
                comentario: actual.comentario || "",
            });
            setCompras((prev) => prev.map((item) => (
                item.id === compra.id ? { ...item, resena } : item
            )));
            setResenas((prev) => ({ ...prev, [compra.id]: {} }));
        } catch (err) {
            setError(err.message || "No se pudo guardar la reseña.");
        } finally {
            setSaving(null);
        }
    };

    if (loading) return <Loading message="Cargando tus compras" />;

    return (
        <section className="mis-compras-page">
            <div className="mis-compras-hero">
                <div>
                    <span>Recibos</span>
                    <h1>Tus compras</h1>
                    <p>Consulta tus pedidos premium. La receta completa se desbloquea cuando el admin la envia y tu confirmas que la recibiste.</p>
                </div>
                <div className="mis-compras-total">
                    <small>Total pagado</small>
                    <strong>{dinero(total)}</strong>
                    <p>{compras.length} pedido{compras.length === 1 ? "" : "s"} registrado{compras.length === 1 ? "" : "s"}</p>
                </div>
            </div>

            {error && <div className="mis-compras-alert">{error}</div>}

            {compras.length === 0 ? (
                <div className="mis-compras-empty">
                    <span>Sin compras todavia</span>
                    <h2>Aun no tienes pedidos.</h2>
                    <p>Cuando compres una receta premium, su pedido y comprobante apareceran aqui.</p>
                    <Link to="/recetas">Explorar recetas</Link>
                </div>
            ) : (
                <div className="mis-compras-list">
                    {compras.map((compra) => (
                        <article key={compra.id} className="mis-compra-recibo">
                            <header>
                                <div>
                                    <span>Recibo ChefIA</span>
                                    <h2>Pedido #{compra.id}</h2>
                                    <p>{fecha(compra.created_at)}</p>
                                </div>
                                <strong>{dinero(compra.precio_pagado)}</strong>
                            </header>

                            <div className="mis-compra-body">
                                <img src={recetaImagen(compra.receta?.imagen)} alt={compra.receta?.titulo || "Receta"} onError={imagenFallback} />
                                <div>
                                    <small>{compra.receta?.categoria?.nombre || "Premium"}</small>
                                    <h3>{compra.receta?.titulo || "Receta premium"}</h3>
                                    <p>{compra.receta?.descripcion || "Receta desbloqueada para tu cuenta."}</p>
                                    <dl>
                                        <div>
                                            <dt>Estado</dt>
                                            <dd>{estadoTexto[compra.estado] || compra.estado || "Pagado"}</dd>
                                        </div>
                                        <div>
                                            <dt>Metodo</dt>
                                            <dd>{compra.metodo_pago || "Simulacion de tarjeta"}</dd>
                                        </div>
                                        <div>
                                            <dt>Terminacion</dt>
                                            <dd>{compra.tarjeta_ultimos4 ? `**** ${compra.tarjeta_ultimos4}` : "No registrada"}</dd>
                                        </div>
                                        <div>
                                            <dt>Referencia</dt>
                                            <dd>{compra.referencia_efectivo || compra.referencia_pago || `CHF-${compra.id}`}</dd>
                                        </div>
                                        {compra.referencia_reembolso && (
                                            <div>
                                                <dt>Reembolso</dt>
                                                <dd>{compra.referencia_reembolso}</dd>
                                            </div>
                                        )}
                                    </dl>
                                    {compra.estado === "cancelado" && (
                                        <p className="mis-compra-notice">
                                            Tu pedido fue cancelado. Se genero un reembolso
                                            {compra.referencia_reembolso ? ` con referencia ${compra.referencia_reembolso}` : ""}.
                                        </p>
                                    )}
                                    {compra.estado === "pendiente_pago" && compra.referencia_efectivo && (
                                        <p className="mis-compra-notice">
                                            Paga en OXXO con la referencia {compra.referencia_efectivo}. El admin confirmara el pago.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <footer>
                                <span>Gracias por cocinar con ChefIA</span>
                                <div className="mis-compra-actions">
                                    {compra.estado === "enviado" && (
                                        <button
                                            type="button"
                                            onClick={() => confirmarEntrega(compra.id)}
                                            disabled={saving === compra.id}
                                        >
                                            {saving === compra.id ? "Confirmando..." : "Recibir receta"}
                                        </button>
                                    )}
                                    {compra.estado === "entregado" && (
                                        <Link to={`/recetas/${compra.receta_id}`}>Ver receta</Link>
                                    )}
                                </div>
                            </footer>

                            {compra.estado === "entregado" && (
                                <div className="mis-compra-review">
                                    <div>
                                        <span>Reseña</span>
                                        <h3>{compra.resena ? "Tu calificacion" : "Califica esta receta"}</h3>
                                    </div>
                                    <div className="mis-stars" aria-label="Calificacion">
                                        {[1, 2, 3, 4, 5].map((star) => {
                                            const actual = resenas[compra.id]?.calificacion || compra.resena?.calificacion || 0;
                                            return (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    className={actual >= star ? "active" : ""}
                                                    onClick={() => setResenas((prev) => ({
                                                        ...prev,
                                                        [compra.id]: {
                                                            ...prev[compra.id],
                                                            calificacion: star,
                                                        },
                                                    }))}
                                                >
                                                    ★
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <textarea
                                        value={resenas[compra.id]?.comentario ?? compra.resena?.comentario ?? ""}
                                        onChange={(e) => setResenas((prev) => ({
                                            ...prev,
                                            [compra.id]: {
                                                ...prev[compra.id],
                                                comentario: e.target.value,
                                                calificacion: prev[compra.id]?.calificacion || compra.resena?.calificacion || 5,
                                            },
                                        }))}
                                        placeholder="Cuenta como te fue con esta receta..."
                                        rows={3}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => guardarResena(compra)}
                                        disabled={saving === `resena-${compra.id}`}
                                    >
                                        {saving === `resena-${compra.id}` ? "Guardando..." : compra.resena ? "Actualizar reseña" : "Publicar reseña"}
                                    </button>
                                </div>
                            )}
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default MisCompras;
