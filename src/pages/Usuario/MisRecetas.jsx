import { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Loading from "../../components/Loading";
import { UserContext } from "../../context/UserProvider";
import { getCategorias } from "../../helpers/categorias";
import { DEFAULT_RECIPE_IMAGE, imagenFallback, recetaImagen } from "../../helpers/images";
import { createReceta, deleteReceta, getRecetas, updateReceta } from "../../helpers/recetas";
import "./MisRecetas.css";

const formInicial = {
    titulo: "",
    descripcion: "",
    ingredientes: "",
    pasos: "",
    categoria_id: "",
    tiempo_preparacion: "",
    imagen: DEFAULT_RECIPE_IMAGE,
    usar_imagen_default: true,
    es_premium: false,
    precio: "",
    imagen_archivo: null,
};

const fecha = (valor) =>
    new Date(valor).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

const lineas = (texto = "") =>
    texto
        .split(/\r?\n/)
        .map((linea) => linea.trim())
        .filter(Boolean);

const MisRecetas = () => {
    const { user } = useContext(UserContext);
    const [recetas, setRecetas] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [formData, setFormData] = useState(formInicial);
    const [modal, setModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [editando, setEditando] = useState(null);

    const cargarDatos = async () => {
        setError("");
        try {
            const [recetasData, categoriasData] = await Promise.all([
                getRecetas(),
                getCategorias(),
            ]);

            const listaCategorias = Array.isArray(categoriasData) ? categoriasData : [];
            setCategorias(listaCategorias);
            setRecetas(Array.isArray(recetasData) ? recetasData : []);
            setFormData((prev) => ({
                ...prev,
                categoria_id: prev.categoria_id || listaCategorias[0]?.id || "",
            }));
        } catch (err) {
            setError(err.message || "No pude cargar tus recetas.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarDatos();
    }, []);

    const misRecetas = useMemo(
        () => recetas.filter((receta) => Number(receta.usuario_id) === Number(user?.id)),
        [recetas, user?.id],
    );

    const premium = misRecetas.filter((receta) => receta.es_premium).length;
    const gratis = misRecetas.length - premium;

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (type === "file") {
            setFormData((prev) => ({
                ...prev,
                imagen_archivo: e.target.files?.[0] || null,
                usar_imagen_default: !e.target.files?.[0] && prev.usar_imagen_default,
            }));
            return;
        }

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const abrirFormulario = () => {
        setFormData({
            ...formInicial,
            categoria_id: categorias[0]?.id || "",
        });
        setEditando(null);
        setError("");
        setModal(true);
    };

    const abrirEdicion = (receta) => {
        setFormData({
            titulo: receta.titulo || "",
            descripcion: receta.descripcion || "",
            ingredientes: receta.ingredientes || "",
            pasos: receta.pasos || "",
            categoria_id: receta.categoria_id || categorias[0]?.id || "",
            tiempo_preparacion: receta.tiempo_preparacion || "",
            imagen: receta.imagen || DEFAULT_RECIPE_IMAGE,
            usar_imagen_default: !receta.imagen || receta.imagen === DEFAULT_RECIPE_IMAGE,
            imagen_archivo: null,
            es_premium: Boolean(receta.es_premium),
            precio: receta.precio || "",
        });
        setEditando(receta);
        setError("");
        setModal(true);
    };

    const crearPayload = () => {
        const payload = new FormData();
        payload.append("titulo", formData.titulo);
        payload.append("descripcion", formData.descripcion);
        payload.append("ingredientes", formData.ingredientes);
        payload.append("pasos", formData.pasos);
        payload.append("categoria_id", Number(formData.categoria_id));
        payload.append("tiempo_preparacion", Number(formData.tiempo_preparacion || 0));
        payload.append("imagen", formData.usar_imagen_default ? DEFAULT_RECIPE_IMAGE : (formData.imagen || DEFAULT_RECIPE_IMAGE));
        payload.append("es_premium", formData.es_premium ? "1" : "0");
        payload.append("precio", formData.es_premium ? Number(formData.precio || 0) : "");
        if (formData.imagen_archivo) {
            payload.append("imagen_archivo", formData.imagen_archivo);
        }

        return payload;
    };

    const guardarReceta = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");

        try {
            const receta = editando
                ? await updateReceta(editando.id, crearPayload())
                : await createReceta(crearPayload());

            setRecetas((prev) => editando
                ? prev.map((item) => item.id === receta.id ? receta : item)
                : [receta, ...prev]);
            setModal(false);
            setEditando(null);
        } catch (err) {
            setError(err.message || "No se pudo guardar la receta.");
        } finally {
            setSaving(false);
        }
    };

    const eliminarReceta = async (receta) => {
        if (!window.confirm(`Eliminar "${receta.titulo}"?`)) return;
        setSaving(true);
        setError("");

        try {
            await deleteReceta(receta.id);
            setRecetas((prev) => prev.filter((item) => item.id !== receta.id));
        } catch (err) {
            setError(err.message || "No se pudo eliminar la receta.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <Loading message="Cargando tus recetas" />;

    return (
        <section className="mis-recetas-page">
            <div className="mis-recetas-hero">
                <div>
                    <span>Mi cocina</span>
                    <h1>Tus recetas</h1>
                    <p>Administra las recetas que subiste a ChefIA y publica nuevas ideas desde esta misma ventana.</p>
                </div>
                <button type="button" onClick={abrirFormulario}>
                    Subir receta
                </button>
            </div>

            <div className="mis-recetas-metrics">
                <article>
                    <span>Total</span>
                    <strong>{misRecetas.length}</strong>
                    <small>recetas publicadas</small>
                </article>
                <article>
                    <span>Gratis</span>
                    <strong>{gratis}</strong>
                    <small>visibles completas</small>
                </article>
                <article>
                    <span>Premium</span>
                    <strong>{premium}</strong>
                    <small>con venta simulada</small>
                </article>
            </div>

            {error && <div className="mis-recetas-alert">{error}</div>}

            {misRecetas.length === 0 ? (
                <div className="mis-recetas-empty">
                    <span>Sin publicaciones</span>
                    <h2>Aun no has subido recetas.</h2>
                    <p>Cuando publiques una receta aparecera aqui con sus visitas, favoritos y compras.</p>
                    <button type="button" onClick={abrirFormulario}>Publicar primera receta</button>
                </div>
            ) : (
                <div className="mis-recetas-grid">
                    {misRecetas.map((receta) => (
                        <article key={receta.id} className="mis-receta-card">
                            <img src={recetaImagen(receta.imagen)} alt={receta.titulo} onError={imagenFallback} />
                            <div>
                                <small>{receta.categoria?.nombre || "Sin categoria"} · {fecha(receta.created_at)}</small>
                                <h2>{receta.titulo}</h2>
                                <p>{receta.descripcion}</p>
                                <div className="mis-receta-stats">
                                    <span>{receta.favoritos_count || 0} me gusta</span>
                                    <span>{receta.comentarios_count || 0} comentarios</span>
                                    <span>{receta.compras_count || 0} compras</span>
                                </div>
                                <footer>
                                    <b>{receta.es_premium ? `Premium $${receta.precio}` : "Gratis"}</b>
                                    <div className="mis-receta-actions">
                                        <Link to={`/recetas/${receta.id}`}>Ver detalle</Link>
                                        <button type="button" onClick={() => abrirEdicion(receta)}>Editar</button>
                                        <button type="button" onClick={() => eliminarReceta(receta)} disabled={saving}>Eliminar</button>
                                    </div>
                                </footer>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {modal && (
                <div className="mis-recetas-modal-backdrop" onClick={() => setModal(false)}>
                    <form className="mis-recetas-form" onSubmit={guardarReceta} onClick={(e) => e.stopPropagation()}>
                        <div className="mis-recetas-form-head">
                            <span>{editando ? "Editar receta" : "Nueva receta"}</span>
                            <h2>{editando ? "Actualizar publicacion" : "Publicar en ChefIA"}</h2>
                            <p>Llena los datos principales. Si marcas premium, ingredientes y pasos se bloquean hasta la compra.</p>
                        </div>

                        <label>
                            <span>Titulo</span>
                            <input name="titulo" value={formData.titulo} onChange={handleChange} required />
                        </label>

                        <label>
                            <span>Descripcion</span>
                            <textarea name="descripcion" value={formData.descripcion} onChange={handleChange} rows="3" required />
                        </label>

                        <div className="mis-recetas-form-grid">
                            <label>
                                <span>Categoria</span>
                                <select name="categoria_id" value={formData.categoria_id} onChange={handleChange} required>
                                    {categorias.map((categoria) => (
                                        <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                <span>Minutos</span>
                                <input type="number" min="1" name="tiempo_preparacion" value={formData.tiempo_preparacion} onChange={handleChange} required />
                            </label>
                        </div>

                        <div className="mis-recetas-image-options">
                            <label className="mis-recetas-check">
                                <input
                                    type="checkbox"
                                    name="usar_imagen_default"
                                    checked={formData.usar_imagen_default && !formData.imagen_archivo}
                                    onChange={handleChange}
                                    disabled={Boolean(formData.imagen_archivo)}
                                />
                                <span>Usar imagen por defecto</span>
                            </label>

                            <label>
                                <span>Subir imagen</span>
                                <input type="file" name="imagen_archivo" accept="image/jpeg,image/png,image/webp" onChange={handleChange} />
                                <small>Opcional. Puedes subir JPG, PNG o WEBP. Si no eliges una, ChefIA usara la imagen por defecto.</small>
                            </label>
                        </div>

                        <label>
                            <span>Ingredientes</span>
                            <textarea
                                name="ingredientes"
                                value={formData.ingredientes}
                                onChange={handleChange}
                                rows="5"
                                required
                                placeholder={"Escribe un ingrediente por linea\nEjemplo:\nTortillas\nSalsa verde\nPollo deshebrado"}
                            />
                            <small>Cada renglon se mostrara como un ingrediente separado.</small>
                        </label>

                        <label>
                            <span>Pasos</span>
                            <textarea
                                name="pasos"
                                value={formData.pasos}
                                onChange={handleChange}
                                rows="5"
                                required
                                placeholder={"Escribe un paso por linea\nEjemplo:\nCalienta la salsa.\nAgrega los totopos.\nSirve con pollo y crema."}
                            />
                            <small>Cada renglon se convertira en un paso numerado dentro del detalle.</small>
                        </label>

                        {(lineas(formData.ingredientes).length > 0 || lineas(formData.pasos).length > 0) && (
                            <div className="mis-recetas-preview">
                                {lineas(formData.ingredientes).length > 0 && (
                                    <div>
                                        <span>Vista de ingredientes</span>
                                        <ul>
                                            {lineas(formData.ingredientes).slice(0, 5).map((ingrediente, index) => (
                                                <li key={`${ingrediente}-${index}`}>- {ingrediente}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {lineas(formData.pasos).length > 0 && (
                                    <div>
                                        <span>Vista de pasos</span>
                                        <ol>
                                            {lineas(formData.pasos).slice(0, 5).map((paso, index) => (
                                                <li key={`${paso}-${index}`}>{index + 1}.- {paso}</li>
                                            ))}
                                        </ol>
                                    </div>
                                )}
                            </div>
                        )}

                        <label className="mis-recetas-check">
                            <input type="checkbox" name="es_premium" checked={formData.es_premium} onChange={handleChange} />
                            <span>Receta premium</span>
                        </label>

                        {formData.es_premium && (
                            <label>
                                <span>Precio</span>
                                <input type="number" min="1" step="0.01" name="precio" value={formData.precio} onChange={handleChange} required />
                            </label>
                        )}

                        <div className="mis-recetas-form-actions">
                            <button type="button" onClick={() => setModal(false)}>Cancelar</button>
                            <button type="submit" disabled={saving}>{saving ? "Guardando..." : editando ? "Guardar cambios" : "Publicar receta"}</button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
};

export default MisRecetas;
