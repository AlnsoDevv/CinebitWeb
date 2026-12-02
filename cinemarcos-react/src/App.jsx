import {useState, useEffect} from 'react';
import Header from './components/Header.jsx';
import MovieCard from './components/MovieCard.jsx';
import Filter from './components/Filter.jsx';
import MoviePages from './Pages/MoviePages.jsx';
import SignIn from './Pages/SignIn.jsx';
import Register from './Pages/Register.jsx';
import Profile from './Pages/Profile.jsx';
import './Styles/index.css';
import './Styles/catalogue.css';
import GenreRow from './components/GenreRow.jsx';
import Admin from './Pages/Admin.jsx';
import Footer from './components/Footer.jsx';

function App() {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedGenre, setSelectedGenre] = useState("Todos");
    const [sortBy, setSortBy] = useState("recientes");
    const [seccionInicio, setSeccionInicio] = useState("explorar");
    const [currentUser, setCurrentUser] = useState(null);
    const [comentarios, setComentarios] = useState([]);
    const [peliculas, setPeliculas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [vista, setVista] = useState("home");
    const [selectedMovieId, setSelectedMovieId] = useState(null);
    const [filterOpen, setFilterOpen] = useState(false);

    const cargarPeliculas = async () => {
        try {
            const res = await fetch('/api/peliculas');
            if (!res.ok) throw new Error('Error al conectar con la API');
            const data = await res.json();
            setPeliculas(data);
            setError(null);
        } catch (err) {
            console.error(err);
            setError(err.message);
        }
    };

    useEffect(() => {
        async function cargarSesion() {
            try {
                const res = await fetch('/api/me');
                if (res.ok) {
                    const data = await res.json();
                    setCurrentUser({
                        id: data._id,
                        nombre: data.email.split("@")[0],
                        email: data.email,
                        rol: data.rol,
                        favoritos: data.favoritos || []
                    });
                }
            } catch (err) {
                console.error('No hay sesion activa:', err);
            }
        }

        cargarSesion();
    }, []);

    useEffect(() => {
        async function cargarCatalogo() {
            setCargando(true);
            await cargarPeliculas();
            setCargando(false);
        }

        cargarCatalogo();
    }, []);

    useEffect(() => {
        async function cargarComentarios() {
            try {
                const res = await fetch('/api/comentarios');
                if (res.ok) {
                    const data = await res.json();
                    setComentarios(data);
                }
            } catch (err) {
                console.error('Error al cargar comentarios:', err);
            }
        }

        cargarComentarios();
    }, []);

    const obtenerGeneros = (pelicula) => {
        if (pelicula.genres?.length) return pelicula.genres;
        if (pelicula.genre) return [pelicula.genre];
        return [];
    };

    const movie = peliculas.find(
        (pelicula) =>
            String(pelicula._id || pelicula.id) === String(selectedMovieId)
    );

    const handleOpenMovie = (id) => {
        setSelectedMovieId(id);
        setVista("home");
    };

    useEffect(() => {
        if (selectedMovieId && vista === "home") {
            window.scrollTo(0, 0);
        }
    }, [selectedMovieId, vista]);

    const handleLogin = (userData) => {
        setCurrentUser(userData);
        setVista("home");
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/logout', {method: 'POST'});
        } catch (err) {
            console.error(err);
        } finally {
            setCurrentUser(null);
            setVista("home");
        }
    };

    const handleAddComentario = async (peliculaId, texto, rating) => {
        if (!currentUser) return false;

        try {
            const res = await fetch('/api/comentarios', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({peliculaId, texto, rating})
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Error al guardar comentario');
            }

            const nuevo = await res.json();
            setComentarios((prev) => [nuevo, ...prev]);
            await cargarPeliculas();
            return true;
        } catch (err) {
            console.error(err);
            alert(err.message);
            return false;
        }
    };

    const handleFavorito = async (peliculaId) => {
        try {
            const res = await fetch(`/api/favoritos/${peliculaId}`, {
                method: "PATCH"
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Error al actualizar favoritos");
            }

            setCurrentUser((actual) => ({
                ...actual,
                favoritos: data.favoritos
            }));
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteComentario = async (comentarioId) => {
        const confirmar = window.confirm("¿Seguro que quieres eliminar este comentario?");

        if (!confirmar) return;

        try {
            const res = await fetch(`/api/comentarios/${comentarioId}`, {
                method: "DELETE"
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Error al eliminar comentario");
            }

            setComentarios((actuales) =>
                actuales.filter((comentario) => comentario._id !== comentarioId)
            );

            await cargarPeliculas();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleNavigate = (nuevaVista) => {
        setVista(nuevaVista);

        if (nuevaVista === "home") {
            setSelectedMovieId(null);
        }
    };

    const handleGenreFromMovie = (genero) => {
        setSearchTerm("");
        setSelectedGenre(genero);
        setSeccionInicio("todas");
        setSelectedMovieId(null);
        setVista("home");
        setFilterOpen(false);
        window.scrollTo(0, 0);
    };

    const peliculasFiltradas = peliculas
        .filter((pelicula) =>
            pelicula.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
            (
                selectedGenre === "Todos" ||
                obtenerGeneros(pelicula).includes(selectedGenre)
            )
        )
        .sort((a, b) => {
            if (sortBy === "az") return a.title.localeCompare(b.title);
            if (sortBy === "estreno") return b.year - a.year;
            if (sortBy === "rating") return b.rating - a.rating;

            return String(b._id || b.id || '')
                .localeCompare(String(a._id || a.id || ''));
        });

    const generos = [
        ...new Set(
            peliculas.flatMap((pelicula) => obtenerGeneros(pelicula))
        )
    ].filter((genero) =>
        peliculas.filter((pelicula) =>
            obtenerGeneros(pelicula).includes(genero)
        ).length > 8
    );

    const sinFiltros =
        searchTerm === "" &&
        selectedGenre === "Todos";

    if (vista === "signin") {
        return (<>
            <Header
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                currentUser={currentUser}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
            />

            <SignIn
                onLogin={handleLogin}
                onNavigateRegister={() => setVista("register")}
            />

            <Footer />
        </>);
    }

    if (vista === "register") {
        return (<>
            <Header
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                currentUser={currentUser}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
            />

            <Register
                onRegisterSuccess={handleLogin}
                onNavigateLogin={() => setVista("signin")}
            />

            <Footer />
        </>);
    }

    if (vista === "perfil" && currentUser) {
        return (<>
            <Header
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                currentUser={currentUser}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
            />

            <Profile
                currentUser={currentUser}
                comentarios={comentarios.filter(
                    (c) =>
                        c.usuarioId &&
                        String(c.usuarioId) === String(currentUser.id)
                )}
                onDeleteComentario={handleDeleteComentario}
                peliculas={peliculas}
                onOpenMovie={(id) => {
                    setSelectedMovieId(id);
                    setVista("home");
                }}
                onFavorito={handleFavorito}
            />

            <Footer />
        </>);
    }

    if (vista === "admin" && currentUser?.rol === "admin") {
        return (<>
            <Header
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                currentUser={currentUser}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
            />

            <Admin
                peliculas={peliculas}
                onPeliculaCreada={(nueva) => {
                    setPeliculas((actuales) => [
                        ...actuales,
                        nueva
                    ]);
                }}
                onPeliculaEliminada={(id) => {
                    setPeliculas((actuales) =>
                        actuales.filter(
                            (pelicula) =>
                                String(pelicula._id || pelicula.id) !== String(id)
                        )
                    );
                }}
            />

            <Footer />
        </>);
    }

    if (movie && vista === "home") {
        return (<>
            <Header
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                currentUser={currentUser}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
            />

            <MoviePages
                key={movie._id || movie.id}
                movie={movie}
                currentUser={currentUser}
                comentarios={comentarios.filter(
                    (c) =>
                        String(c.peliculaId) ===
                        String(movie._id || movie.id)
                )}
                onAddComentario={handleAddComentario}
                onDeleteComentario={handleDeleteComentario}
                peliculas={peliculas}
                onOpenMovie={handleOpenMovie}
                onFavorito={handleFavorito}
                onRequireLogin={() => setVista("signin")}
                onGenreClick={handleGenreFromMovie}
            />

            <Footer />
        </>);
    }

    return (<>
        <Header
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            currentUser={currentUser}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
        />

        <main>
            <div className="homeSections">
                <div className="homeSections">
                    <button
                        className={
                            seccionInicio === "explorar"
                                ? "homeSection active"
                                : "homeSection"
                        }
                        onClick={() => {
                            setSeccionInicio("explorar");
                            setSelectedGenre("Todos");
                            setFilterOpen(false);
                        }}
                    >
                        Explorar
                    </button>

                    <button
                        className={
                            seccionInicio === "todas"
                                ? "homeSection active"
                                : "homeSection"
                        }
                        onClick={() => {
                            setSeccionInicio("todas");
                            setFilterOpen(false);
                        }}
                    >
                        Todas las películas
                    </button>

                    {seccionInicio === "todas" && (
                        <button
                            className="filterButton"
                            onClick={() => setFilterOpen(true)}
                        >
                            <span className="material-symbols-outlined">
                                tune
                            </span>
                            Filtrar y ordenar
                        </button>
                    )}
                </div>
            </div>

            {filterOpen && (
                <Filter
                    closeFilter={() => setFilterOpen(false)}
                    peliculas={peliculas}
                    selectedGenre={selectedGenre}
                    onGenreChange={setSelectedGenre}
                    sortBy={sortBy}
                    onSortChange={setSortBy}
                />
            )}

            {cargando ? (
                <p
                    style={{
                        color: "white",
                        textAlign: "center",
                        margin: "40px"
                    }}
                >
                    Cargando catálogo...
                </p>
            ) : error ? (
                <p
                    style={{
                        color: "#ff6b6b",
                        textAlign: "center",
                        margin: "40px"
                    }}
                >
                    {error}
                </p>
            ) : seccionInicio === "explorar" && sinFiltros ? (<>
                {generos.map((genero) => (
                    <GenreRow
                        key={genero}
                        titulo={genero}
                        peliculas={peliculas.filter((pelicula) =>
                            obtenerGeneros(pelicula).includes(genero)
                        )}
                        onSelectMovie={setSelectedMovieId}
                    />
                ))}
            </>) : (
                <section className="movies">
                    {peliculasFiltradas.map((pelicula) => (
                        <MovieCard
                            key={pelicula._id || pelicula.id}
                            id={pelicula._id || pelicula.id}
                            title={pelicula.title}
                            posterUrl={pelicula.posterUrl}
                            year={pelicula.year}
                            rating={pelicula.rating}
                            onSelectMovie={setSelectedMovieId}
                        />
                    ))}
                </section>
            )}
        </main>

        <Footer />
    </>);
}

export default App;