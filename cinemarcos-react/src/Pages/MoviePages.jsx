import { useState } from 'react';
import './MoviePage.css';
import Recommended from "../components/Recommended.jsx";

function MoviePage({movie, currentUser, comentarios = [], onAddComentario, onDeleteComentario, peliculas = [], onOpenMovie, onFavorito,onRequireLogin}) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [texto, setTexto] = useState("");
  const [calificacion, setCalificacion] = useState(5);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!texto.trim()) return;

    onAddComentario(movie._id || movie.id, texto, calificacion);
    setTexto("");
    setMostrarFormulario(false);
  };

    const peliculaId = movie._id || movie.id;

    const esFavorita = currentUser?.favoritos?.some(
        (id) => String(id) === String(peliculaId)
    );

  return (
    <main className="movieMain">
      <h1 className="movieTitle">{movie.title}</h1>
        <div className="movieLayout">
            <div className="movieContent">

      <section className="posterTrailer">
        <div className="moviePoster">
          <img src={movie.posterUrl} alt={`Póster de ${movie.title}`} />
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
        <p>{movie.year}</p>
      </section>

      <div className="movieButtons">
          <button
              className="buttonFav"
              onClick={() => {
                  if (!currentUser) {
                      onRequireLogin();
                      return;
                  }

                  onFavorito(peliculaId);
              }}
          >
              {esFavorita ? "Quitar de favoritos" : "Añadir a favoritos"}
          </button>

        <button
          className="buttonQualify"
          onClick={() => setMostrarFormulario(!mostrarFormulario)}
        >
          {mostrarFormulario ? "Cancelar" : "Calificar"}
        </button>
      </div>

      {mostrarFormulario && (
        <section className="form-calificar-container">
          {currentUser ? (
            <form onSubmit={handleSubmit} className="form-calificar">
              <h3>
                Calificar película como <strong>{currentUser.nombre}</strong>
              </h3>
                <div className="ratingStars">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setCalificacion(star)}
                            className={star <= calificacion ? "starActive" : "starInactive"}
                        >
                            ★
                        </button>
                    ))}
                </div>
              <textarea
                rows="3"
                placeholder="Escribe tu reseña u opinión sobre la película..."
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                required
                className="textarea-comentario"
              />
              <button type="submit" className="btn-publicar">
                Publicar Comentario
              </button>
            </form>
          ) : (
            <p className="mensaje-login-requerido">
              Debes iniciar sesión para calificar y comentar.
            </p>
          )}
        </section>
      )}

      <section className="seccion-comentarios">
        <h2>Reseñas y Comentarios ({comentarios.length})</h2>
        {comentarios.length === 0 ? (
          <p className="sin-comentarios">No hay comentarios disponibles :p</p>
        ) : (
          <div className="lista-comentarios">
              {comentarios.map((c) => {
                  const puedeBorrar =
                      currentUser &&
                      (
                          currentUser.rol === "admin" ||
                          (
                              c.usuarioId &&
                              String(c.usuarioId) === String(currentUser.id)
                          )
                      );

                  return (
                      <div key={c.id || c._id} className="comentario-item">
                          <div className="comentario-header">
                              <strong>{c.usuario}</strong>

                              <div className="comentario-actions">
                                  <span>{"★".repeat(c.rating)}</span>

                                  {puedeBorrar && (
                                      <button
                                          className="comentario-delete"
                                          onClick={() => onDeleteComentario(c._id)}
                                          title="Eliminar comentario"
                                      >
                                          <svg
                                              viewBox="0 0 24 24"
                                              fill="none"
                                              stroke="currentColor"
                                              strokeWidth="2.2"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                          >
                                              <path d="M3 6h18" />
                                              <path d="M8 6V4h8v2" />
                                              <path d="M19 6l-1 14H6L5 6" />
                                              <path d="M10 11v6" />
                                              <path d="M14 11v6" />
                                          </svg>
                                      </button>
                                  )}
                              </div>
                          </div>

                          <p className="comentario-texto">{c.texto}</p>
                          <small className="comentario-fecha">{c.fecha}</small>
                      </div>
                  );
              })}
          </div>
        )}
      </section>
            </div>
            <Recommended
                currentMovieId={movie._id || movie.id}
                peliculas={peliculas}
                onOpenMovie={onOpenMovie}
            /> </div>
    </main>
  );
}

export default MoviePage;
