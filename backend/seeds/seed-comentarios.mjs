import 'dotenv/config';
import mongoose from 'mongoose';
import { Pelicula } from '../pelicula.mjs';
import { Usuario } from '../usuario.mjs';
import { Comentario } from '../comentario.mjs';

const MONGODB_URI = process.env.MONGODB_URI;
const TMDB_TOKEN = process.env.TMDB_TOKEN;

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

if (!MONGODB_URI) {
    throw new Error('Falta MONGODB_URI en backend/.env');
}

if (!TMDB_TOKEN) {
    throw new Error('Falta TMDB_TOKEN en backend/.env');
}

const textos = {
    1: [
        'No me gustó, se me hizo muy difícil de terminar.',
        'Tenía expectativas, pero no funcionó para mí.',
        'No conecté con la historia ni con los personajes.',
        'Se me hizo bastante mala.',
        'No la volvería a ver.'
    ],
    2: [
        'Tiene algunas cosas buenas, pero en general no me convenció.',
        'La idea era interesante, pero siento que pudo ser mucho mejor.',
        'Entretenida por momentos, aunque bastante floja.',
        'No es terrible, pero esperaba bastante más.',
        'Tiene sus momentos, pero no termina de funcionar.'
    ],
    3: [
        'Está bien, cumple pero tampoco me impresionó.',
        'Entretenida para verla una vez.',
        'Tiene cosas buenas y otras que no me convencieron tanto.',
        'Me pareció una película correcta.',
        'No está mal, aunque tampoco destaca demasiado.'
    ],
    4: [
        'Me gustó bastante, la recomendaría.',
        'Muy entretenida y con varios momentos buenos.',
        'Me sorprendió para bien.',
        'Buena película, probablemente la volvería a ver.',
        'Me gustaron mucho la historia y los personajes.'
    ],
    5: [
        'Excelente, me encantó de principio a fin.',
        'De mis favoritas, totalmente recomendada.',
        'Muy buena película, la volvería a ver sin duda.',
        'Me encantó, prácticamente no le cambiaría nada.',
        'Una película increíble.'
    ]
};

const textosSinteticos = Object.values(textos).flat();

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

function obtenerCampo(candidatos) {
    return candidatos.find(
        (campo) => Comentario.schema.path(campo)
    );
}

const campoPelicula = obtenerCampo([
    'peliculaId',
    'movieId'
]);

const campoUsuario = obtenerCampo([
    'usuario',
    'usuarioId',
    'userId',
    'autorId'
]);

const campoEmail = obtenerCampo([
    'usuarioEmail',
    'email'
]);

const campoTexto = obtenerCampo([
    'texto',
    'comentario',
    'comment'
]);

const campoRating = obtenerCampo([
    'rating',
    'calificacion'
]);

if (!campoPelicula || !campoTexto || !campoRating) {
    throw new Error(
        `No se reconocio la estructura de Comentario. Campos encontrados: ${Object.keys(Comentario.schema.paths).join(', ')}`
    );
}

function valorParaCampo(campo, id) {
    const tipo = Comentario.schema.path(campo)?.instance;

    if (tipo === 'ObjectId') {
        return id;
    }

    return String(id);
}

function hash(texto) {
    let resultado = 0;

    for (let i = 0; i < texto.length; i++) {
        resultado =
            (resultado * 31 + texto.charCodeAt(i)) >>> 0;
    }

    return resultado;
}

function elegir(lista, semilla) {
    return lista[semilla % lista.length];
}

function generarRatings(
    ratingTmdb,
    cantidadNueva,
    objetivoTotal,
    sumaExistentes,
    semilla
) {
    if (cantidadNueva <= 0) {
        return [];
    }

    let referencia = ratingTmdb / 2;

    if (ratingTmdb < 5.5) {
        referencia = Math.min(referencia - 0.5, 2.4);
    }

    referencia = Math.max(1, referencia);

    const sumaObjetivo = Math.round(
        referencia * objetivoTotal
    );

    const minimoNuevo = cantidadNueva;
    const maximoNuevo = cantidadNueva * 5;

    const sumaNueva = Math.max(
        minimoNuevo,
        Math.min(
            maximoNuevo,
            sumaObjetivo - sumaExistentes
        )
    );

    const base = Math.floor(
        sumaNueva / cantidadNueva
    );

    const resto =
        sumaNueva - base * cantidadNueva;

    const ratings = Array(cantidadNueva).fill(base);

    for (let i = 0; i < resto; i++) {
        ratings[i]++;
    }

    const desplazamiento =
        semilla % ratings.length;

    return [
        ...ratings.slice(desplazamiento),
        ...ratings.slice(0, desplazamiento)
    ];
}

async function recalcularRating(pelicula) {
    const filtro = {
        [campoPelicula]: valorParaCampo(
            campoPelicula,
            pelicula._id
        )
    };

    const comentarios =
        await Comentario.find(filtro);

    if (comentarios.length === 0) {
        pelicula.rating = 0;
        await pelicula.save();
        return;
    }

    const suma = comentarios.reduce(
        (total, comentario) =>
            total + Number(comentario[campoRating]),
        0
    );

    pelicula.rating = Number(
        (suma / comentarios.length).toFixed(1)
    );

    await pelicula.save();
}

async function poblarComentarios() {
    await mongoose.connect(MONGODB_URI);

    try {
        console.log('Conectado a MongoDB');

        const eliminados =
            await Comentario.deleteMany({
                [campoTexto]: {
                    $in: textosSinteticos
                }
            });

        console.log(
            `Comentarios sinteticos anteriores eliminados: ${eliminados.deletedCount}`
        );

        const peliculas = await Pelicula.find({
            tmdbId: { $exists: true, $ne: null }
        });

        let usuarios = await Usuario.find({
            rol: { $ne: 'admin' }
        });

        if (usuarios.length < 3) {
            usuarios = await Usuario.find({});
        }

        if (usuarios.length < 3) {
            throw new Error(
                'Se necesitan al menos 3 usuarios para poblar los comentarios'
            );
        }

        console.log(
            `Peliculas encontradas: ${peliculas.length}`
        );

        console.log(
            `Usuarios disponibles: ${usuarios.length}`
        );

        let creados = 0;

        for (const pelicula of peliculas) {
            const semilla = hash(
                String(pelicula.tmdbId)
            );

            const objetivo =
                semilla % 2 === 0 ? 2 : 3;

            const filtroPelicula = {
                [campoPelicula]: valorParaCampo(
                    campoPelicula,
                    pelicula._id
                )
            };

            const existentes =
                await Comentario.find(filtroPelicula);

            const faltan = Math.max(
                0,
                objetivo - existentes.length
            );

            const detalles = await pedirTmdb(
                `/movie/${pelicula.tmdbId}`,
                {
                    language: 'es-ES'
                }
            );

            const sumaExistentes =
                existentes.reduce(
                    (total, comentario) =>
                        total +
                        Number(
                            comentario[campoRating]
                        ),
                    0
                );

            const ratings = generarRatings(
                detalles.vote_average,
                faltan,
                objetivo,
                sumaExistentes,
                semilla
            );

            const usuariosUsados = new Set();

            for (const comentario of existentes) {
                if (
                    campoUsuario &&
                    comentario[campoUsuario]
                ) {
                    usuariosUsados.add(
                        String(
                            comentario[campoUsuario]
                        )
                    );
                }

                if (
                    campoEmail &&
                    comentario[campoEmail]
                ) {
                    usuariosUsados.add(
                        String(
                            comentario[campoEmail]
                        )
                    );
                }
            }

            const disponibles = usuarios.filter(
                (usuario) =>
                    !usuariosUsados.has(
                        String(usuario._id)
                    ) &&
                    !usuariosUsados.has(
                        String(usuario.email)
                    )
            );

            for (let i = 0; i < faltan; i++) {
                const usuario =
                    disponibles[
                    (semilla + i) %
                    disponibles.length
                        ];

                const rating = ratings[i];

                const nuevoComentario = {
                    [campoPelicula]:
                        valorParaCampo(
                            campoPelicula,
                            pelicula._id
                        ),
                    [campoTexto]:
                        elegir(
                            textos[rating],
                            semilla + i
                        ),
                    [campoRating]: rating
                };

                if (campoUsuario) {
                    const tipoUsuario =
                        Comentario.schema.path(
                            campoUsuario
                        )?.instance;

                    nuevoComentario[campoUsuario] =
                        tipoUsuario === 'ObjectId'
                            ? usuario._id
                            : usuario.email;
                }

                if (campoEmail) {
                    nuevoComentario[campoEmail] =
                        usuario.email;
                }

                await Comentario.create(
                    nuevoComentario
                );

                creados++;
            }

            await recalcularRating(pelicula);

            const totalComentarios =
                await Comentario.countDocuments(
                    filtroPelicula
                );

            console.log(
                `POBLADA: ${pelicula.title} | ${totalComentarios} reseñas | Cinebit ${pelicula.rating}/5 | TMDb ${(detalles.vote_average / 2).toFixed(1)}/5`
            );
        }

        console.log('\nSeed terminado');

        console.log(
            `Comentarios nuevos: ${creados}`
        );

        console.log(
            `Comentarios totales: ${await Comentario.countDocuments()}`
        );
    } finally {
        await mongoose.disconnect();
        console.log('Desconectado de MongoDB');
    }
}

await poblarComentarios();