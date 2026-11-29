import './MovieCard.css';

function MovieCard({ id, title, posterUrl, year, rating, onSelectMovie }) {
    const ratingRedondeado = Math.round(Number(rating) * 2) / 2;

    return (
        <article className="movie" onClick={() => onSelectMovie(id)}>
            <a
                href={`/peliculas/${id}`}
                onClick={(e) => {
                    e.preventDefault();
                    onSelectMovie(id);
                }}
            >
                <img
                    className="poster"
                    src={posterUrl}
                    alt={`Póster de ${title}`}
                />
            </a>

            <p className="stars">
                {[1, 2, 3, 4, 5].map((star) => {
                    let fill = 0;

                    if (ratingRedondeado >= star) {
                        fill = 100;
                    } else if (ratingRedondeado >= star - 0.5) {
                        fill = 50;
                    }

                    return (
                        <span
                            key={star}
                            className="ratingStar"
                            style={{ '--fill': `${fill}%` }}
                        >
              ★
            </span>
                    );
                })}
            </p>

            <h2>{title}</h2>
            <p className="year">{year}</p>
        </article>
    );
}

export default MovieCard;