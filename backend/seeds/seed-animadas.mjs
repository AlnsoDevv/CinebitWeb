import 'dotenv/config';
import mongoose from 'mongoose';
import { Pelicula } from '../pelicula.mjs';

const TMDB_TOKEN = process.env.TMDB_TOKEN;
const MONGODB_URI = process.env.MONGODB_URI;

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_URL = 'https://image.tmdb.org/t/p/w500';

const animadas = [
    {
        query: 'Toy Story',
        year: 1995
    },
    {
        query: 'The Incredibles',
        year: 2004
    },
    {
        query: 'Ratatouille',
        year: 2007
    }
];

if (!TMDB_TOKEN) {
    throw new Error('Falta TMDB_TOKEN en backend/.env');
}

if (!MONGODB_URI) {
    throw new Error('Falta MONGODB_URI en backend/.env');
}

async function pedirTmdb(ruta, parametros = {}) {
    const url = new URL(`${TMDB_BASE_URL}${ruta}`);

    for (const [clave, valor] of Object.entries(parametros)) {
        url.searchParams.set(clave, valor);
    }

    const respuesta = await fetch(url, {
        headers: {
            Authorization: `Bearer ${TMDB_TOKEN}`,
            accept: 'application/json'
        }
    });

    if (!respuesta.ok) {
        throw new Error(
            `TMDb respondio ${respuesta.status}: ${await respuesta.text()}`
        );
    }

    return respuesta.json();
}

function obtenerTrailer(videos = []) {
    const trailers = videos.filter(
        (video) =>
            video.site === 'YouTube' &&
            video.type === 'Trailer'
    );

    const trailer =
        trailers.find((video) => video.official) ||
        trailers[0];

    if (!trailer) return '';

    return `https://www.youtube.com/embed/${trailer.key}`;
}

async function buscarPelicula(query, year) {
    const resultado = await pedirTmdb(
        '/search/movie',
        {
            query,
            year,
            language: 'es-ES',
            include_adult: 'false'
        }
    );

    const candidatas = resultado.results
        .filter((pelicula) => {
            if (!pelicula.release_date) return false;

            return Number(
                pelicula.release_date.slice(0, 4)
            ) === year;
        })
        .sort(
            (a, b) =>
                b.vote_count - a.vote_count
        );

    return candidatas[0] || null;
}

async function agregarAnimadas() {
    await mongoose.connect(MONGODB_URI);

    try {
        console.log('Conectado a MongoDB');

        for (const animada of animadas) {
            const encontrada =
                await buscarPelicula(
                    animada.query,
                    animada.year
                );

            if (!encontrada) {
                console.log(
                    `NO ENCONTRADA: ${animada.query}`
                );

                continue;
            }

            const existente =
                await Pelicula.findOne({
                    tmdbId: encontrada.id
                });

            if (existente) {
                console.log(
                    `YA EXISTE: ${existente.title}`
                );

                continue;
            }

            const detalles = await pedirTmdb(
                `/movie/${encontrada.id}`,
                {
                    language: 'es-ES',
                    append_to_response: 'videos'
                }
            );

            const nueva = await Pelicula.create({
                tmdbId: detalles.id,
                title: detalles.title,
                genres: detalles.genres
                    .map((genero) => genero.name)
                    .slice(0, 3),
                year: Number(
                    detalles.release_date.slice(0, 4)
                ),
                posterUrl: detalles.poster_path
                    ? `${TMDB_IMAGE_URL}${detalles.poster_path}`
                    : '',
                trailerUrl: obtenerTrailer(
                    detalles.videos?.results
                ),
                description:
                    detalles.overview || ''
            });

            console.log(
                `AGREGADA: ${nueva.title} | ${nueva.genres.join(', ')}`
            );
        }

        console.log(
            `Peliculas totales: ${await Pelicula.countDocuments()}`
        );
    } finally {
        await mongoose.disconnect();
        console.log('Desconectado de MongoDB');
    }
}

await agregarAnimadas();