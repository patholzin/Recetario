export const DEFAULT_RECIPE_IMAGE = "/img/fondo-login.webp";

const apiOrigin = () => {
    try {
        return new URL(import.meta.env.VITE_API_URL).origin;
    } catch {
        return "";
    }
};

export const recetaImagen = (imagen) => {
    if (!imagen) return DEFAULT_RECIPE_IMAGE;

    if (imagen.startsWith("/img/")) return imagen;

    if (imagen.startsWith("/storage/")) {
        const origin = apiOrigin();
        return origin ? `${origin}${imagen}` : imagen;
    }

    try {
        const url = new URL(imagen);
        if (url.pathname.startsWith("/storage/")) {
            const origin = apiOrigin();
            return origin ? `${origin}${url.pathname}${url.search}` : imagen;
        }

        if (["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) {
            const origin = apiOrigin();
            if (!origin) return imagen;
            const base = new URL(origin);
            url.protocol = base.protocol;
            url.hostname = base.hostname;
            url.port = base.port;
        }
        return url.toString();
    } catch {
        return imagen;
    }
};

export const imagenFallback = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = DEFAULT_RECIPE_IMAGE;
};
