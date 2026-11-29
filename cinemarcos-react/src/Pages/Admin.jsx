import { useEffect, useState } from "react";
import "./Admin.css";

function Admin({peliculas, onPeliculaCreada, onPeliculaEliminada}) {
    const [usuarios, setUsuarios] = useState([]);
    const [error, setError] = useState("");
    const [busquedaUsuario, setBusquedaUsuario] = useState("");
    const [busquedaPelicula, setBusquedaPelicula] = useState("");
    const [formPelicula, setFormPelicula] = useState({
        title: "",
        genre1: "",
        genre2: "",
        genre3: "",
        year: "",
        posterUrl: "",
        trailerUrl: "",
        description: ""
    });

    useEffect(() => {
        async function cargarUsuarios() {
            try {
                const res = await fetch("/api/usuarios");

                if (!res.ok) {
                    throw new Error("No se pudieron cargar los usuarios");
                }

                const data = await res.json();
                setUsuarios(data);
            } catch (err) {
                setError(err.message);
            }
        }

        cargarUsuarios();
    }, []);

    const cambiarRol = async (usuarioId, nuevoRol) => {
        try {
            const res = await fetch(`/api/usuarios/${usuarioId}/rol`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ rol: nuevoRol })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Error al cambiar rol");
            }

            const actualizado = await res.json();

            setUsuarios((actuales) =>
                actuales.map((usuario) =>
                    usuario._id === actualizado._id ? actualizado : usuario
                )
            );
        } catch (err) {
            alert(err.message);
        }
    };

    const usuariosFiltrados = usuarios.filter((usuario) =>
        usuario.email.toLowerCase().includes(busquedaUsuario.toLowerCase())
    );

    const handlePeliculaChange = (e) => {
        const { name, value } = e.target;

        setFormPelicula((actual) => ({
            ...actual,
            [name]: value
        }));
    };

    const agregarPelicula = async (e) => {
        e.preventDefault();

        try {
            const res = await fetch("/api/peliculas", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: formPelicula.title,
                    genres: [
                        formPelicula.genre1,
                        formPelicula.genre2,
                        formPelicula.genre3
                    ]
                        .map((genero) => genero.trim())
                        .filter(Boolean),
                    year: Number(formPelicula.year),
                    posterUrl: formPelicula.posterUrl,
                    trailerUrl: formPelicula.trailerUrl,
                    description: formPelicula.description
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Error al agregar pelicula");
            }

            onPeliculaCreada(data);

            setFormPelicula({
                title: "",
                genre1: "",
                genre2: "",
                genre3: "",
                year: "",
                posterUrl: "",
                trailerUrl: "",
                description: ""
            });

        } catch (err) {
            alert(err.message);
        }
    };

    const eliminarPelicula = async (id) => {
        const confirmar = window.confirm(
            "¿Seguro que quieres eliminar esta película?"
        );

        if (!confirmar) return;

        try {
            const res = await fetch(`/api/peliculas/${id}`, {
                method: "DELETE"
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Error al eliminar pelicula");
            }

            onPeliculaEliminada(id);

        } catch (err) {
            alert(err.message);
        }
    };

    const vaciarContenido = async () => {
        const confirmacion = window.prompt(
            'Esto eliminará todas las películas, reseñas y favoritos. Escribe BORRAR TODO para continuar.'
        );

        if (confirmacion !== 'BORRAR TODO') return;

        try {
            const res = await fetch('/api/admin/vaciar-contenido', {
                method: 'DELETE'
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(
                    data.error || 'No se pudo vaciar el contenido'
                );
            }

            alert(
                `Contenido eliminado: ${data.peliculasEliminadas} películas y ${data.comentariosEliminados} reseñas.`
            );

            window.location.reload();
        } catch (err) {
            alert(err.message);
        }
    };

    const peliculasFiltradas = peliculas.filter((pelicula) =>
        pelicula.title
            .toLowerCase()
            .includes(busquedaPelicula.toLowerCase())
    );

    return (
        <main className="admin-page">
            <h1>Panel de Administración</h1>

            {error && <p>{error}</p>}

            <section className="admin-section">
                <h2>Películas</h2>

                <form className="admin-movie-form" onSubmit={agregarPelicula}>
                    <input
                        name="title"
                        placeholder="Título"
                        value={formPelicula.title}
                        onChange={handlePeliculaChange}
                        required
                    />

                    <input
                        name="genre1"
                        placeholder="Género 1"
                        value={formPelicula.genre1}
                        onChange={handlePeliculaChange}
                        required
                    />

                    <input
                        name="genre2"
                        placeholder="Género 2 (opcional)"
                        value={formPelicula.genre2}
                        onChange={handlePeliculaChange}
                    />

                    <input
                        name="genre3"
                        placeholder="Género 3 (opcional)"
                        value={formPelicula.genre3}
                        onChange={handlePeliculaChange}
                    />

                    <input
                        name="year"
                        type="number"
                        placeholder="Año"
                        value={formPelicula.year}
                        onChange={handlePeliculaChange}
                        required
                    />

                    <input
                        name="posterUrl"
                        placeholder="URL del poster"
                        value={formPelicula.posterUrl}
                        onChange={handlePeliculaChange}
                        required
                    />

                    <input
                        name="trailerUrl"
                        placeholder="URL del trailer"
                        value={formPelicula.trailerUrl}
                        onChange={handlePeliculaChange}
                    />

                    <textarea
                        name="description"
                        placeholder="Descripción"
                        value={formPelicula.description}
                        onChange={handlePeliculaChange}
                    />

                    <button type="submit">
                        Agregar película
                    </button>
                </form>

                <input
                    className="admin-search"
                    placeholder="Buscar película..."
                    value={busquedaPelicula}
                    onChange={(e) => setBusquedaPelicula(e.target.value)}
                />

                {peliculasFiltradas.map((pelicula) => (
                    <div className="admin-user" key={pelicula._id}>
            <span>
                {pelicula.title} ({pelicula.year})
            </span>

                        <button
                            className="admin-delete"
                            onClick={() => eliminarPelicula(pelicula._id)}
                            title="Eliminar película"
                        >
                            <span className="material-symbols-outlined">
                                delete
                            </span>
                        </button>
                    </div>
                ))}
            </section>

            <section className="admin-section">
                <h2>Usuarios</h2>

                <input
                    type="text"
                    placeholder="Buscar usuario..."
                    value={busquedaUsuario}
                    onChange={(e) => setBusquedaUsuario(e.target.value)}
                    className="admin-search"
                />

                {usuariosFiltrados.map((usuario) => (
                    <div className="admin-user" key={usuario._id}>
                        <span>{usuario.email}</span>

                        <select
                            value={usuario.rol}
                            onChange={(e) =>
                                cambiarRol(usuario._id, e.target.value)
                            }
                        >
                            <option value="usuario">Usuario</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                ))}
            </section>
            <section className="admin-section admin-danger-section">
                <h2>Vaciar contenido</h2>

                <p>
                    Elimina todas las películas, reseñas y favoritos de Cinebit.
                </p>

                <button
                    className="admin-danger-button"
                    onClick={vaciarContenido}
                >
        <span className="material-symbols-outlined">
            delete_forever
        </span>

                    Vaciar contenido
                </button>
            </section>
        </main>
    );
}

export default Admin;