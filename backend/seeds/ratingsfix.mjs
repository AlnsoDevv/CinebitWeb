import 'dotenv/config';
import mongoose from 'mongoose';
import { Pelicula } from '../pelicula.mjs';
import { Comentario } from '../comentario.mjs';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Falta MONGODB_URI en backend/.env');
}

async function recalcularRatings() {
  await mongoose.connect(MONGODB_URI);

  try {
    console.log('Conectado a MongoDB');

    const peliculas = await Pelicula.find({});

    for (const pelicula of peliculas) {
      const comentarios = await Comentario.find({
        peliculaId: String(pelicula._id)
      });

      let rating = 0;

      if (comentarios.length > 0) {
        const suma = comentarios.reduce(
            (total, comentario) =>
              total + Number(comentario.rating),
            0
        );

        rating = Number(
            (suma / comentarios.length).toFixed(1)
        );
      }

      await Pelicula.findByIdAndUpdate(
          pelicula._id,
          { rating }
      );

      console.log(
          `${pelicula.title}: ${comentarios.length} reseñas -> ${rating}/5`
      );
    }

    console.log('Ratings recalculados correctamente');
  } finally {
    await mongoose.disconnect();
    console.log('Desconectado de MongoDB');
  }
}

await recalcularRatings();