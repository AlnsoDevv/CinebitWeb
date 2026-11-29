import 'dotenv/config';
import mongoose from 'mongoose';
import { Pelicula } from '../pelicula.mjs';

const TMDB_TOKEN = process.env.TMDB_TOKEN;
const MONGODB_URI = process.env.MONGODB_URI;

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_URL = 'https://image.tmdb.org/t/p/w500';

const OBJETIVOS = {
    buenas: 50,
    medias: 30,
    malas: 20
};

if (!TMDB_TOKEN) {
    throw new Error('Falta TMDB_TOKEN en backend/.env');
}

if (!MONGODB_URI) {
    throw new Error('Falta MONGODB_URI en backend/.env');
}

async function pedirTmdb(ruta, parametros = {}) {
    const url = new URL(`${TMDB_BASE_URL}${ruta}`);

    for (const [clave, valor] of Object.entries(parametros)) {
        if (valor !== undefined && valor !== null && valor !== '') {
            url.searchParams.set(clave, valor);
        }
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
    const trailersYoutube = videos.filter(
        (video) =>
            video.site === 'YouTube' &&
            video.type === 'Trailer'
    );

    const trailer =
        trailersYoutube.find((video) => video.official) ||
        trailersYoutube[0];

    if (!trailer) return '';

    return `https://www.youtube.com/embed/${trailer.key}`;
}

async function obtenerDetalles(tmdbId) {
    const detallesEs = await pedirTmdb(
        `/movie/${tmdbId}`,
        {
            language: 'es-ES',
            append_to_response: 'videos'
        }
    );

    let detallesEn = null;

    if (
        !detallesEs.overview ||
        !obtenerTrailer(detallesEs.videos?.results)
    ) {
        detallesEn = await pedirTmdb(
            `/movie/${tmdbId}`,
            {
                language: 'en-US',
                append_to_response: 'videos'
            }
        );
    }

    return {
        tmdbId: detallesEs.id,
        title: detallesEs.title,
        genres: detallesEs.genres
            .map((genero) => genero.name)
            .slice(0, 3),
        year: detallesEs.release_date
            ? Number(detallesEs.release_date.slice(0, 4))
            : null,
        posterUrl: detallesEs.poster_path
            ? `${TMDB_IMAGE_URL}${detallesEs.poster_path}`
            : '',
        trailerUrl:
            obtenerTrailer(detallesEs.videos?.results) ||
            obtenerTrailer(detallesEn?.videos?.results) ||
            '',
        description:
            detallesEs.overview ||
            detallesEn?.overview ||
            '',
        tmdbRating: detallesEs.vote_average
    };
}

function clasificarRating(rating) {
    if (rating >= 7.5) {
        return 'buenas';
    }

    if (rating >= 5.5) {
        return 'medias';
    }

    return 'malas';
}

function peliculaUtil(pelicula) {
    return (
        pelicula.posterUrl &&
        pelicula.year &&
        pelicula.genres.length > 0 &&
        pelicula.description
    );
}

async function contarPeliculasExistentes(peliculas) {
    const conteo = {
        buenas: 0,
        medias: 0,
        malas: 0
    };

    for (const pelicula of peliculas) {
        if (!pelicula.tmdbId) {
            throw new Error(
                `${pelicula.title} no tiene tmdbId`
            );
        }

        const detalles = await obtenerDetalles(
            pelicula.tmdbId
        );

        const grupo = clasificarRating(
            detalles.tmdbRating
        );

        conteo[grupo]++;

        console.log(
            `EXISTENTE: ${pelicula.title} | ${detalles.tmdbRating.toFixed(1)}/10 | ${grupo}`
        );
    }

    return conteo;
}

async function completarGrupo({
                                  grupo,
                                  cantidad,
                                  ratingMin,
                                  ratingMax,
                                  idsOcupados
                              }) {
    let agregadas = 0;
    let pagina = 1;

    while (agregadas < cantidad) {
        const resultado = await pedirTmdb(
            '/discover/movie',
            {
                language: 'es-ES',
                include_adult: 'false',
                include_video: 'false',
                sort_by: 'vote_count.desc',
                'vote_average.gte': ratingMin,
                'vote_average.lte': ratingMax,
                page: pagina
            }
        );

        if (resultado.results.length === 0) {
            break;
        }

        for (const candidata of resultado.results) {
            if (agregadas >= cantidad) {
                break;
            }

            if (idsOcupados.has(candidata.id)) {
                continue;
            }

            try {
                const datos = await obtenerDetalles(
                    candidata.id
                );

                if (!peliculaUtil(datos)) {
                    continue;
                }

                if (
                    clasificarRating(datos.tmdbRating) !==
                    grupo
                ) {
                    continue;
                }

                await Pelicula.create({
                    tmdbId: datos.tmdbId,
                    title: datos.title,
                    genres: datos.genres,
                    year: datos.year,
                    posterUrl: datos.posterUrl,
                    trailerUrl: datos.trailerUrl,
                    description: datos.description
                });

                idsOcupados.add(datos.tmdbId);
                agregadas++;

                console.log(
                    `AGREGADA ${grupo.toUpperCase()}: ${datos.title} | ${datos.tmdbRating.toFixed(1)}/10`
                );
            } catch (err) {
                console.error(
                    `ERROR con ${candidata.title}:`,
                    err.message
                );
            }
        }

        if (pagina >= resultado.total_pages) {
            break;
        }

        pagina++;
    }

    if (agregadas < cantidad) {
        throw new Error(
            `Solo se pudieron agregar ${agregadas} de ${cantidad} peliculas del grupo ${grupo}`
        );
    }
}

async function poblarPeliculas() {
    await mongoose.connect(MONGODB_URI);

    try {
        console.log('Conectado a MongoDB');

        const existentes = await Pelicula.find({});

        console.log(
            `Peliculas actuales en Cinebit: ${existentes.length}`
        );

        if (existentes.length > 100) {
            throw new Error(
                'La base ya tiene mas de 100 peliculas'
            );
        }

        if (existentes.length === 100) {
            console.log(
                'Cinebit ya tiene 100 peliculas. No se agregara nada.'
            );

            return;
        }

        const idsOcupados = new Set(
            existentes
                .map((pelicula) => pelicula.tmdbId)
                .filter(Boolean)
                .map(Number)
        );

        const conteo = await contarPeliculasExistentes(
            existentes
        );

        console.log('\nDistribucion actual:');
        console.log(`Buenas: ${conteo.buenas}`);
        console.log(`Medias: ${conteo.medias}`);
        console.log(`Malas: ${conteo.malas}`);

        const faltanBuenas = Math.max(
            0,
            OBJETIVOS.buenas - conteo.buenas
        );

        const faltanMedias = Math.max(
            0,
            OBJETIVOS.medias - conteo.medias
        );

        const faltanMalas = Math.max(
            0,
            OBJETIVOS.malas - conteo.malas
        );

        const totalFaltante =
            faltanBuenas +
            faltanMedias +
            faltanMalas;

        const espaciosDisponibles =
            100 - existentes.length;

        if (totalFaltante !== espaciosDisponibles) {
            throw new Error(
                `La distribucion objetivo no puede completarse sin superar 100 peliculas. Faltan ${totalFaltante} segun categorias, pero hay ${espaciosDisponibles} espacios.`
            );
        }

        console.log('\nSe agregaran:');
        console.log(`Buenas: ${faltanBuenas}`);
        console.log(`Medias: ${faltanMedias}`);
        console.log(`Malas: ${faltanMalas}`);

        await completarGrupo({
            grupo: 'buenas',
            cantidad: faltanBuenas,
            ratingMin: 7.5,
            ratingMax: 10,
            idsOcupados
        });

        await completarGrupo({
            grupo: 'medias',
            cantidad: faltanMedias,
            ratingMin: 5.5,
            ratingMax: 7.49,
            idsOcupados
        });

        await completarGrupo({
            grupo: 'malas',
            cantidad: faltanMalas,
            ratingMin: 0.1,
            ratingMax: 5.49,
            idsOcupados
        });

        const total = await Pelicula.countDocuments();

        console.log('\nSeed terminado');
        console.log(`Peliculas totales: ${total}`);
    } finally {
        await mongoose.disconnect();
        console.log('Desconectado de MongoDB');
    }
}

await poblarPeliculas();