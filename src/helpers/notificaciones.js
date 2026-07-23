export const getNotificaciones = async () => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/notificaciones`, {
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Error al cargar notificaciones");
    return data;
};

export const marcarNotificacionLeida = async (id) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/notificaciones/${id}/leer`, {
        method: "PATCH",
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Error al marcar notificacion");
    return data;
};

export default { getNotificaciones, marcarNotificacionLeida };
