import { useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Loading from "../../components/Loading";
import { UserContext } from "../../context/UserProvider";
import { deleteComentario, storeComentario, updateComentario } from "../../helpers/comentarios";
import { comprarReceta, confirmarEntregaCompra } from "../../helpers/compras";
import { imagenFallback, recetaImagen } from "../../helpers/images";
import { getReceta } from "../../helpers/recetas";
import "./DetalleReceta.css";

const formatearDinero = (valor) =>
    Number(valor || 0).toLocaleString("es-MX", {
        style: "currency",
        currency: "MXN",
    });

const formatearFecha = (fecha) =>
    new Date(fecha).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const iniciales = (nombre = "Usuario") =>
    nombre
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((parte) => parte[0])
        .join("")
        .toUpperCase();

const dividirLineas = (texto = "") =>
    texto
        .split(/\r?\n|\. /)
        .map((linea) => linea.trim())
        .filter(Boolean);

const estadoPedidoTexto = {
    pendiente_pago: "Pendiente de pago",
    pagado: "Pago confirmado",
    enviado: "Receta enviada",
    entregado: "Entregada",
};

const limpiarNumeroTarjeta = (valor = "") => valor.replace(/\D+/g, "").slice(0, 16);

const formatearNumeroTarjeta = (valor = "") =>
    limpiarNumeroTarjeta(valor)
        .replace(/(.{4})/g, "$1 ")
        .trim();

const formatearExpiracion = (valor = "") => {
    const limpio = valor.replace(/\D+/g, "").slice(0, 4);
    if (limpio.length <= 2) return limpio;
    return `${limpio.slice(0, 2)}/${limpio.slice(2)}`;
};

const tarjetaGuardadaInicial = () => {
    try {
        return JSON.parse(localStorage.getItem("chefia_tarjeta_demo") || "null");
    } catch {
        return null;
    }
};

const DetalleReceta = () => {
    const { id } = useParams();
    const { user } = useContext(UserContext);

    const [receta, setReceta] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [comprando, setComprando] = useState(false);
    const [errorCompra, setErrorCompra] = useState(null);
    const [nuevoComentario, setNuevoComentario] = useState("");
    const [comentarioEditando, setComentarioEditando] = useState(null);
    const [textoEditando, setTextoEditando] = useState("");
    const [enviandoComentario, setEnviandoComentario] = useState(false);
    const [errorComentario, setErrorComentario] = useState(null);
    const [checkoutTarjetaOpen, setCheckoutTarjetaOpen] = useState(false);
    const [tarjetaGuardada, setTarjetaGuardada] = useState(tarjetaGuardadaInicial);
    const [modoTarjeta, setModoTarjeta] = useState(tarjetaGuardadaInicial() ? "guardada" : "nueva");
    const [tarjeta, setTarjeta] = useState({
        numero: "",
        nombre: user?.name || "",
        expiracion: "",
        cvv: "",
    });

    const cargarReceta = async () => {
        setLoading(true);
        setError(null);

        try {
            const data = await getReceta(id);
            setReceta(data);
        } catch (err) {
            setError(err.message || "No se pudo cargar la receta.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarReceta();
    }, [id]);

    const handleComprar = async (metodo = "tarjeta", tarjetaPago = null) => {
        setComprando(true);
        setErrorCompra(null);

        try {
            await comprarReceta(receta.id, tarjetaPago, metodo);
            try {
                const carrito = JSON.parse(localStorage.getItem("chefia_carrito") || "[]");
                localStorage.setItem(
                    "chefia_carrito",
                    JSON.stringify(carrito.filter((item) => item.id !== receta.id))
                );
            } catch {
                localStorage.setItem("chefia_carrito", "[]");
            }
            await cargarReceta();
            return true;
        } catch (err) {
            if (err.message?.toLowerCase().includes("ya has comprado")) {
                await cargarReceta();
                return true;
            } else {
                setErrorCompra(err.message);
                return false;
            }
        } finally {
            setComprando(false);
        }
    };

    const abrirPagoTarjeta = () => {
        setErrorCompra(null);
        setModoTarjeta(tarjetaGuardada ? "guardada" : "nueva");
        setTarjeta((prev) => ({
            ...prev,
            nombre: prev.nombre || user?.name || "",
            cvv: "",
        }));
        setCheckoutTarjetaOpen(true);
    };

    const confirmarPagoTarjeta = async (event) => {
        event.preventDefault();
        const usaGuardada = modoTarjeta === "guardada" && tarjetaGuardada;
        const numeroLimpio = usaGuardada
            ? `000000000000${tarjetaGuardada.ultimos4 || "0000"}`
            : limpiarNumeroTarjeta(tarjeta.numero);

        if (!usaGuardada && (numeroLimpio.length < 16 || tarjeta.expiracion.length < 5 || !tarjeta.nombre.trim())) {
            setErrorCompra("Completa los datos de la tarjeta simulada.");
            return;
        }

        if (tarjeta.cvv.length < 3) {
            setErrorCompra("Confirma el CVV de la tarjeta simulada.");
            return;
        }

        const datosTarjeta = {
            numero: numeroLimpio,
            nombre: usaGuardada ? tarjetaGuardada.nombre || user?.name || "Usuario ChefIA" : tarjeta.nombre,
            expiracion: usaGuardada ? tarjetaGuardada.expiracion || "12/30" : tarjeta.expiracion,
            cvv: tarjeta.cvv,
        };

        const compraRegistrada = await handleComprar("tarjeta", datosTarjeta);
        if (!compraRegistrada) return;

        if (!usaGuardada) {
            const nuevaGuardada = {
                ultimos4: numeroLimpio.slice(-4),
                nombre: tarjeta.nombre,
                expiracion: tarjeta.expiracion,
            };
            localStorage.setItem("chefia_tarjeta_demo", JSON.stringify(nuevaGuardada));
            setTarjetaGuardada(nuevaGuardada);
        }

        setCheckoutTarjetaOpen(false);
    };

    const handleRecibirPedido = async () => {
        if (!receta?.pedido_activo?.id) return;
        setComprando(true);
        setErrorCompra(null);

        try {
            await confirmarEntregaCompra(receta.pedido_activo.id);
            await cargarReceta();
        } catch (err) {
            setErrorCompra(err.message || "No se pudo confirmar la entrega.");
        } finally {
            setComprando(false);
        }
    };

    const handleComentar = async (e) => {
        e.preventDefault();
        if (!nuevoComentario.trim()) return;

        setEnviandoComentario(true);
        setErrorComentario(null);

        try {
            await storeComentario(receta.id, user.id, nuevoComentario.trim());
            setNuevoComentario("");
            await cargarReceta();
        } catch (err) {
            setErrorComentario(err.message);
        } finally {
            setEnviandoComentario(false);
        }
    };

    const guardarEdicionComentario = async (comentario) => {
        if (!textoEditando.trim()) return;
        setEnviandoComentario(true);
        setErrorComentario(null);

        try {
            await updateComentario(comentario.id, textoEditando.trim());
            setComentarioEditando(null);
            setTextoEditando("");
            await cargarReceta();
        } catch (err) {
            setErrorComentario(err.message || "No se pudo editar el comentario.");
        } finally {
            setEnviandoComentario(false);
        }
    };

    const eliminarComentario = async (comentario) => {
        if (!window.confirm("Eliminar este comentario?")) return;
        setEnviandoComentario(true);
        setErrorComentario(null);

        try {
            await deleteComentario(comentario.id);
            await cargarReceta();
        } catch (err) {
            setErrorComentario(err.message || "No se pudo eliminar el comentario.");
        } finally {
            setEnviandoComentario(false);
        }
    };

    if (loading) return <Loading message="Cargando detalle" />;

    if (error) {
        return (
            <div className="detalle-page">
                <section className="detalle-error">
                    <h1>No se pudo abrir la receta</h1>
                    <p>{error}</p>
                    <Link to="/recetas">Volver al feed</Link>
                </section>
            </div>
        );
    }

    const ingredientes = dividirLineas(receta.ingredientes);
    const pasos = dividirLineas(receta.pasos);

    return (
        <div className="detalle-page">
            <Link to="/recetas" className="detalle-back">
                <span>←</span>
                Volver al feed
            </Link>

            <section className="detalle-hero">
                <div className="detalle-hero-copy">
                    <span>{receta.categoria?.nombre || "Receta"}</span>
                    <h1>{receta.titulo}</h1>
                    <p>{receta.descripcion}</p>

                    <div className="detalle-meta-row">
                        <div>
                            <strong>{receta.tiempo_preparacion || "--"} min</strong>
                            <small>Tiempo</small>
                        </div>
                        <div>
                            <strong>{receta.es_premium ? "Premium" : "Gratis"}</strong>
                            <small>Tipo</small>
                        </div>
                        <div>
                            <strong>{receta.usuario?.name || "Usuario"}</strong>
                            <small>Autor</small>
                        </div>
                    </div>
                </div>

                <div className="detalle-author-card">
                    <div className="detalle-avatar">{iniciales(receta.usuario?.name)}</div>
                    <h2>{receta.usuario?.name || "Usuario"}</h2>
                    <p>Publicada el {formatearFecha(receta.updated_at)}</p>
                    {receta.es_premium && <span>{formatearDinero(receta.precio)}</span>}
                </div>
            </section>

            {receta.imagen && (
                <section className="detalle-image-panel">
                    <img src={recetaImagen(receta.imagen)} alt={receta.titulo} onError={imagenFallback} />
                </section>
            )}

            {receta.comprada && (
                <section className="detalle-owned">
                    <span>Receta comprada</span>
                    <h2>Esta receta premium ya esta desbloqueada para tu cuenta.</h2>
                </section>
            )}

            {receta.bloqueada ? (
                <section className="detalle-locked">
                    <span>Receta premium</span>
                    {receta.pedido_activo ? (
                        <>
                            <h2>Ya tienes un pedido para esta receta.</h2>
                            <p>
                                Estado actual: <strong>{estadoPedidoTexto[receta.pedido_activo.estado] || receta.pedido_activo.estado}</strong>.
                                {receta.pedido_activo.estado === "pendiente_pago" && receta.pedido_activo.referencia_efectivo
                                    ? ` Paga con la referencia ${receta.pedido_activo.referencia_efectivo} y espera confirmacion.`
                                    : " Te avisaremos cuando puedas recibirla y desbloquearla."}
                            </p>
                            {receta.pedido_activo.estado === "enviado" && (
                                <div className="detalle-buy-actions">
                                    <button type="button" onClick={handleRecibirPedido} disabled={comprando}>
                                        {comprando ? "Confirmando..." : "Recibir y desbloquear"}
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <h2>Haz el pedido y recibe la receta para ver ingredientes y pasos.</h2>
                            <p>
                                Esta receta esta bloqueada porque es contenido premium.
                                Cuando el admin la envie, recibiras una notificacion para confirmar entrega y desbloquearla.
                            </p>
                            <div className="detalle-buy-actions">
                                <button type="button" onClick={abrirPagoTarjeta} disabled={comprando}>
                                    {comprando ? "Procesando..." : `Pagar con tarjeta ${formatearDinero(receta.precio)}`}
                                </button>
                                <button type="button" onClick={() => handleComprar("efectivo_oxxo")} disabled={comprando}>
                                    Generar referencia OXXO
                                </button>
                            </div>
                        </>
                    )}
                    {errorCompra && <p className="detalle-inline-error">{errorCompra}</p>}
                </section>
            ) : (
                <section className="detalle-content-grid">
                    <article className="detalle-panel">
                        <span>Preparacion</span>
                        <h2>Ingredientes</h2>
                        <ul className="detalle-list">
                            {ingredientes.map((ingrediente, index) => (
                                <li key={`${ingrediente}-${index}`}>{ingrediente}</li>
                            ))}
                        </ul>
                    </article>

                    <article className="detalle-panel">
                        <span>Paso a paso</span>
                        <h2>Instrucciones</h2>
                        <ol className="detalle-steps">
                            {pasos.map((paso, index) => (
                                <li key={`${paso}-${index}`}>{paso}</li>
                            ))}
                        </ol>
                    </article>
                </section>
            )}

            <section className={`detalle-comments-panel ${receta.bloqueada ? "locked" : ""}`}>
                <div className="detalle-section-heading">
                    <span>Comunidad</span>
                    <h2>Comentarios</h2>
                </div>

                {receta.bloqueada ? (
                    <p className="detalle-empty">
                        Los comentarios se activan cuando recibas esta receta premium.
                    </p>
                ) : receta.comentarios?.length > 0 ? (
                    <div className="detalle-comments-list">
                        {receta.comentarios.map((comentario) => (
                            <article key={comentario.id} className="detalle-comment">
                                <span>{iniciales(comentario.usuario?.name)}</span>
                                <div>
                                    <strong>{comentario.usuario?.name || "Usuario"}</strong>
                                    {comentarioEditando === comentario.id ? (
                                        <div className="detalle-comment-edit">
                                            <textarea
                                                value={textoEditando}
                                                onChange={(e) => setTextoEditando(e.target.value)}
                                                rows={3}
                                            />
                                            <button type="button" onClick={() => guardarEdicionComentario(comentario)} disabled={enviandoComentario}>
                                                Guardar
                                            </button>
                                            <button type="button" onClick={() => setComentarioEditando(null)}>Cancelar</button>
                                        </div>
                                    ) : (
                                        <p>{comentario.contenido}</p>
                                    )}
                                    <div className="detalle-comment-actions">
                                        {Number(comentario.usuario_id) === Number(user?.id) && comentarioEditando !== comentario.id && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setComentarioEditando(comentario.id);
                                                    setTextoEditando(comentario.contenido);
                                                }}
                                            >
                                                Editar
                                            </button>
                                        )}
                                        {(Number(comentario.usuario_id) === Number(user?.id) || user?.role === "admin") && (
                                            <button type="button" onClick={() => eliminarComentario(comentario)} disabled={enviandoComentario}>
                                                Eliminar
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <p className="detalle-empty">Aun no hay comentarios en esta receta.</p>
                )}

                {!receta.bloqueada && (
                    <form className="detalle-comment-form" onSubmit={handleComentar}>
                        <textarea
                            value={nuevoComentario}
                            onChange={(e) => setNuevoComentario(e.target.value)}
                            placeholder={`Comentar como ${user?.name || "usuario"}...`}
                            rows={3}
                        />
                        <button type="submit" disabled={enviandoComentario || !nuevoComentario.trim()}>
                            {enviandoComentario ? "Publicando..." : "Publicar comentario"}
                        </button>
                        {errorComentario && <p className="detalle-inline-error">{errorComentario}</p>}
                    </form>
                )}
            </section>

            {checkoutTarjetaOpen && (
                <div className="detalle-checkout-overlay" role="dialog" aria-modal="true">
                    <button
                        type="button"
                        className="detalle-checkout-backdrop"
                        aria-label="Cerrar pago"
                        onClick={() => !comprando && setCheckoutTarjetaOpen(false)}
                    />

                    <form className="detalle-checkout-modal" onSubmit={confirmarPagoTarjeta}>
                        <div className="detalle-checkout-card">
                            <span>ChefIA</span>
                            <strong>
                                {modoTarjeta === "guardada" && tarjetaGuardada
                                    ? `**** **** **** ${tarjetaGuardada.ultimos4}`
                                    : formatearNumeroTarjeta(tarjeta.numero) || "1234 5678 9012 3456"}
                            </strong>
                            <div>
                                <small>{modoTarjeta === "guardada" && tarjetaGuardada ? tarjetaGuardada.nombre : tarjeta.nombre || "Titular"}</small>
                                <small>{modoTarjeta === "guardada" && tarjetaGuardada ? tarjetaGuardada.expiracion : tarjeta.expiracion || "MM/AA"}</small>
                            </div>
                        </div>

                        <div className="detalle-checkout-form">
                            <div className="detalle-checkout-title">
                                <span>Tarjeta simulada</span>
                                <h2>Confirmar pago</h2>
                                <p>El pago quedara registrado y el admin debera enviar la receta para desbloquearla.</p>
                            </div>

                            {tarjetaGuardada && (
                                <div className="detalle-checkout-methods">
                                    <button
                                        type="button"
                                        className={modoTarjeta === "guardada" ? "active" : ""}
                                        onClick={() => setModoTarjeta("guardada")}
                                    >
                                        Misma tarjeta
                                    </button>
                                    <button
                                        type="button"
                                        className={modoTarjeta === "nueva" ? "active" : ""}
                                        onClick={() => setModoTarjeta("nueva")}
                                    >
                                        Otra tarjeta
                                    </button>
                                </div>
                            )}

                            {modoTarjeta === "nueva" || !tarjetaGuardada ? (
                                <>
                                    <label>
                                        Numero de tarjeta
                                        <input
                                            inputMode="numeric"
                                            value={formatearNumeroTarjeta(tarjeta.numero)}
                                            onChange={(e) => setTarjeta({ ...tarjeta, numero: e.target.value })}
                                            placeholder="1234 5678 9012 3456"
                                            required
                                        />
                                    </label>

                                    <label>
                                        Nombre del titular
                                        <input
                                            value={tarjeta.nombre}
                                            onChange={(e) => setTarjeta({ ...tarjeta, nombre: e.target.value })}
                                            placeholder="Nombre como aparece en la tarjeta"
                                            required
                                        />
                                    </label>

                                    <div className="detalle-checkout-row">
                                        <label>
                                            Expira
                                            <input
                                                inputMode="numeric"
                                                value={tarjeta.expiracion}
                                                onChange={(e) => setTarjeta({ ...tarjeta, expiracion: formatearExpiracion(e.target.value) })}
                                                placeholder="MM/AA"
                                                required
                                            />
                                        </label>

                                        <label>
                                            CVV
                                            <input
                                                inputMode="numeric"
                                                value={tarjeta.cvv}
                                                onChange={(e) => setTarjeta({ ...tarjeta, cvv: e.target.value.replace(/\D+/g, "").slice(0, 4) })}
                                                placeholder="123"
                                                required
                                            />
                                        </label>
                                    </div>
                                </>
                            ) : (
                                <div className="detalle-checkout-saved">
                                    <strong>Tarjeta terminada en {tarjetaGuardada.ultimos4}</strong>
                                    <p>Por seguridad simulada, confirma el CVV para usarla otra vez.</p>
                                    <label>
                                        CVV
                                        <input
                                            inputMode="numeric"
                                            value={tarjeta.cvv}
                                            onChange={(e) => setTarjeta({ ...tarjeta, cvv: e.target.value.replace(/\D+/g, "").slice(0, 4) })}
                                            placeholder="123"
                                            required
                                        />
                                    </label>
                                </div>
                            )}

                            {errorCompra && <p className="detalle-inline-error">{errorCompra}</p>}

                            <div className="detalle-checkout-actions">
                                <button type="button" onClick={() => setCheckoutTarjetaOpen(false)} disabled={comprando}>
                                    Cancelar
                                </button>
                                <button type="submit" disabled={comprando}>
                                    {comprando ? "Procesando..." : `Pagar ${formatearDinero(receta.precio)}`}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default DetalleReceta;
