const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
});

export const getResenas = async () => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/resenas`, {
        headers: headers(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Error al cargar reseñas");
    return data;
};

export const crearResena = async ({ receta_id, calificacion, comentario }) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/resenas`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ receta_id, calificacion, comentario }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Error al guardar la reseña");
    return data;
};

export const getReporteResenas = async () => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/resenas/reporte/general`, {
        headers: headers(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Error al cargar reporte de reseñas");
    return data;
};

export default { getResenas, crearResena, getReporteResenas };
