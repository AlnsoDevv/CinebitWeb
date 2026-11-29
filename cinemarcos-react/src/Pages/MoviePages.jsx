import { useState } from 'react';
import './MoviePage.css';
import Recommended from "../components/Recommended.jsx";

function MoviePage({
                       movie,
                       currentUser,
                       comentarios = [],
                       onAddComentario,
                       onDeleteComentario,
                       peliculas = [],
                       onOpenMovie,
                       onFavorito,
                       onRequireLogin
                   }) {
    const [texto, setTexto] = useState("");
    const [calificacion, setCalificacion] = useState(0);

    const peliculaId = movie._id || movie.id;

    const esFavorita = currentUser?.favoritos?.some(
        (id) => String(id) === String(peliculaId)
    );

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!currentUser) {
            onRequireLogin();
            return;
        }

        if (!texto.trim() || calificacion === 0) return;

        onAddComentario(
            peliculaId,
            texto,
            calificacion
        );

        setTexto("");
        setCalificacion(0);
    };

    return (
        <main className="movieMain">

            <div className="movieLayout">

                <div className="movieContent">

                    <div className="movieHeading">
                        <h1 className="movieTitle">
                            {movie.title}
                        </h1>

                        <span className="movieYear">
              {movie.year}
            </span>
                    </div>

                    <section className="posterTrailer">

                        <div className="posterColumn">

                            <div className="moviePoster">
                                <img
                                    src={movie.posterUrl}
                                    alt={`Póster de ${movie.title}`}
                                />
                            </div>

                            <button
                                className={`buttonFav ${
                                    esFavorita ? "active" : ""
                                }`}
                                onClick={() => {
                                    if (!currentUser) {
                                        onRequireLogin();
                                        return;
                                    }

                                    onFavorito(peliculaId);
                                }}
                                title={
                                    esFavorita
                                        ? "Quitar de favoritos"
                                        : "Añadir a favoritos"
                                }
                                aria-pressed={!!esFavorita}
                            >
                <span className="material-symbols-outlined">
                  favorite
                </span>

                                <span>
                  {esFavorita
                      ? "En favoritos"
                      : "Añadir a favoritos"}
                </span>
                            </button>

                        </div>

                        <iframe
                            className="trailerFrame"
                            src={movie.trailerUrl}
                            title={`Tráiler de ${movie.title}`}
                            allowFullScreen
                        ></iframe>

                    </section>

                    <section className="movie-description">
                        <p>{movie.description}</p>
                    </section>

                    <section className="form-calificar-container">

                        <div className="form-calificar">

                            <h2>Tu reseña</h2>

                            <div className="movieRatingStars">

                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        className={`movieStar ${
                                            star <= calificacion
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() => {
                                            if (!currentUser) {
                                                onRequireLogin();
                                                return;
                                            }

                                            setCalificacion(star);
                                        }}
                                        title={
                                            currentUser
                                                ? `${star} estrellas`
                                                : "Inicia sesión para calificar"
                                        }
                                        aria-label={
                                            currentUser
                                                ? `${star} estrellas`
                                                : "Inicia sesión para calificar"
                                        }
                                    >
                    <span className="material-symbols-outlined">
                      star
                    </span>
                                    </button>
                                ))}

                            </div>

                            {currentUser && (
                                <form
                                    onSubmit={handleSubmit}
                                    className="reviewForm"
                                >
                  <textarea
                      rows="4"
                      placeholder="Escribe tu reseña u opinión sobre la película..."
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      required
                      className="textarea-comentario"
                  />

                                    <button
                                        type="submit"
                                        className="btn-publicar"
                                    >
                                        Publicar reseña
                                    </button>
                                </form>
                            )}

                        </div>

                    </section>

                    <section className="seccion-comentarios">

                        <h2>
                            Reseñas y Comentarios ({comentarios.length})
                        </h2>

                        {comentarios.length === 0 ? (

                            <p className="sin-comentarios">
                                No hay comentarios disponibles :p
                            </p>

                        ) : (

                            <div className="lista-comentarios">

                                {comentarios.map((c) => {

                                    const usuarioActualId =
                                        currentUser?._id ||
                                        currentUser?.id;

                                    const puedeBorrar =
                                        currentUser &&
                                        (
                                            currentUser.rol === "admin" ||
                                            (
                                                c.usuarioId &&
                                                String(c.usuarioId) ===
                                                String(usuarioActualId)
                                            )
                                        );

                                    return (
                                        <article
                                            key={c._id || c.id}
                                            className="comentario-item"
                                        >

                                            <div className="comentario-header">

                                                <strong>
                                                    {c.usuario}
                                                </strong>

                                                <div className="comentario-actions">

                                                    <div className="comentario-rating">

                                                        {[1, 2, 3, 4, 5].map((star) => (
                                                            <span
                                                                key={star}
                                                                className={`material-symbols-outlined ${
                                                                    star <= c.rating
                                                                        ? "active"
                                                                        : ""
                                                                }`}
                                                            >
                                star
                              </span>
                                                        ))}

                                                    </div>

                                                    {puedeBorrar && (
                                                        <button
                                                            className="comentario-delete"
                                                            onClick={() =>
                                                                onDeleteComentario(c._id)
                                                            }
                                                            title="Eliminar comentario"
                                                            aria-label="Eliminar comentario"
                                                        >
                              <span className="material-symbols-outlined">
                                delete
                              </span>
                                                        </button>
                                                    )}

                                                </div>

                                            </div>

                                            <p className="comentario-texto">
                                                {c.texto}
                                            </p>

                                            <small className="comentario-fecha">
                                                {c.fecha}
                                            </small>

                                        </article>
                                    );
                                })}

                            </div>
                        )}

                    </section>

                </div>

                <div className="recommendedColumn">
                    <Recommended
                        currentMovieId={peliculaId}
                        peliculas={peliculas}
                        onOpenMovie={onOpenMovie}
                    />
                </div>

            </div>

        </main>
    );
}

export default MoviePage;