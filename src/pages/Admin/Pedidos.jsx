import { useEffect, useMemo, useState } from "react";
import Loading from "../../components/Loading";
import { actualizarEstadoCompra, getReporteVentas } from "../../helpers/compras";
import "./Pedidos.css";

const estados = [
    { key: "pendiente_pago", label: "Pendiente de pago" },
    { key: "pagado", label: "Pagado" },
    { key: "enviado", label: "Enviado" },
    { key: "entregado", label: "Entregado" },
    { key: "cancelado", label: "Cancelado" },
    { key: "eliminado", label: "Eliminado" },
];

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

const siguienteEstado = {
    pendiente_pago: "pagado",
    pagado: "enviado",
};

const Pedidos = () => {
    const [reporte, setReporte] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(null);
    const [error, setError] = useState("");

    const cargarPedidos = async () => {
        setError("");
        try {
            const data = await getReporteVentas();
            setReporte(data);
        } catch (err) {
            setError(err.message || "No se pudieron cargar los pedidos.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarPedidos();
    }, []);

    const cambiarEstado = async (pedido, estado) => {
        let motivo = "";
        if (estado === "cancelado") {
            motivo = window.prompt("Motivo de cancelacion para el usuario:", "Pedido cancelado por administracion.") || "";
        }

        setSaving(`${pedido.id}-${estado}`);
        try {
            await actualizarEstadoCompra(pedido.id, estado, motivo);
            await cargarPedidos();
        } catch (err) {
            setError(err.message || "No se pudo actualizar el pedido.");
        } finally {
            setSaving(null);
        }
    };

    const pedidos = reporte?.compras_recientes || [];
    const porEstado = reporte?.resumen?.por_estado || {};
    const totalPendiente = useMemo(
        () => pedidos
            .filter((pedido) => pedido.estado === "pendiente_pago")
            .reduce((sum, pedido) => sum + Number(pedido.precio_pagado || 0), 0),
        [pedidos],
    );

    if (loading) return <Loading message="Cargando pedidos" />;

    return (
        <section className="admin-crud-page pedidos-page">
            <div className="admin-crud-hero">
                <div>
                    <span>Pedidos</span>
                    <h1>Control de pedidos</h1>
                    <p>Administra pagos pendientes, envios, entregas, cancelaciones y reembolsos simulados.</p>
                </div>
            </div>

            <div className="admin-crud-metrics">
                <article>
                    <span>Pendientes</span>
                    <strong>{porEstado.pendiente_pago || 0}</strong>
                    <small>{dinero(totalPendiente)} por confirmar</small>
                </article>
                <article>
                    <span>Pagados</span>
                    <strong>{porEstado.pagado || 0}</strong>
                    <small>listos para enviar</small>
                </article>
                <article>
                    <span>Enviados</span>
                    <strong>{porEstado.enviado || 0}</strong>
                    <small>esperando entrega</small>
                </article>
                <article>
                    <span>Cancelados</span>
                    <strong>{porEstado.cancelado || 0}</strong>
                    <small>con aviso al usuario</small>
                </article>
            </div>

            {error && <div className="admin-crud-alert">{error}</div>}

            <article className="admin-crud-panel pedidos-panel">
                <div className="admin-crud-panel-head">
                    <div>
                        <span>Operacion</span>
                        <h2>Pedidos recientes</h2>
                    </div>
                    {saving && <small>Actualizando...</small>}
                </div>

                <div className="admin-table-wrap">
                    <table className="admin-table pedidos-table">
                        <thead>
                            <tr>
                                <th>Pedido</th>
                                <th>Usuario</th>
                                <th>Receta</th>
                                <th>Pago</th>
                                <th>Estado</th>
                                <th>Referencia</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pedidos.map((pedido) => {
                                const proximo = siguienteEstado[pedido.estado];

                                return (
                                    <tr key={pedido.id}>
                                        <td>
                                            <strong>#{pedido.id}</strong>
                                            <small>{fecha(pedido.created_at)}</small>
                                        </td>
                                        <td>{pedido.usuario?.name || "Usuario"}</td>
                                        <td>{pedido.receta?.titulo || "Receta eliminada"}</td>
                                        <td>
                                            <strong>{dinero(pedido.precio_pagado)}</strong>
                                            <small>{pedido.metodo_pago}</small>
                                        </td>
                                        <td>
                                            <span className={`pedido-status ${pedido.estado}`}>
                                                {estados.find((estado) => estado.key === pedido.estado)?.label || pedido.estado}
                                            </span>
                                        </td>
                                        <td>
                                            <small>{pedido.referencia_efectivo || pedido.referencia_pago || "Sin referencia"}</small>
                                            {pedido.referencia_reembolso && <small>Reembolso: {pedido.referencia_reembolso}</small>}
                                        </td>
                                        <td>
                                            <div className="pedido-actions">
                                                {proximo && (
                                                    <button
                                                        type="button"
                                                        onClick={() => cambiarEstado(pedido, proximo)}
                                                        disabled={Boolean(saving)}
                                                    >
                                                        Pasar a {estados.find((estado) => estado.key === proximo)?.label}
                                                    </button>
                                                )}
                                                {!["cancelado", "eliminado", "entregado"].includes(pedido.estado) && (
                                                    <button
                                                        type="button"
                                                        className="danger"
                                                        onClick={() => cambiarEstado(pedido, "cancelado")}
                                                        disabled={Boolean(saving)}
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                                {pedido.estado !== "eliminado" && (
                                                    <button
                                                        type="button"
                                                        className="muted"
                                                        onClick={() => cambiarEstado(pedido, "eliminado")}
                                                        disabled={Boolean(saving)}
                                                    >
                                                        Eliminar
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </article>
        </section>
    );
};

export default Pedidos;
