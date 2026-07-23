import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const rutasPrincipales = new Set([
    "/",
    "/auth",
    "/recetas",
    "/dashboard",
    "/perfil",
    "/pedidos",
    "/resenas",
]);

const NativeBackButton = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const locationRef = useRef(location);

    useEffect(() => {
        locationRef.current = location;
    }, [location]);

    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return undefined;

        let listener;

        CapacitorApp.addListener("backButton", () => {
            const path = locationRef.current.pathname;

            if (rutasPrincipales.has(path)) {
                CapacitorApp.minimizeApp();
                return;
            }

            if (window.history.length > 1) {
                navigate(-1);
                return;
            }

            navigate("/recetas", { replace: true });
        }).then((handle) => {
            listener = handle;
        });

        return () => {
            listener?.remove();
        };
    }, [navigate]);

    return null;
};

export default NativeBackButton;
