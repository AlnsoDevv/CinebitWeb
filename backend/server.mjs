import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import * as argon2 from 'argon2';
import { rateLimit } from 'express-rate-limit';
import { Pelicula } from './pelicula.mjs';
import { Usuario } from './usuario.mjs';
import { Comentario } from './comentario.mjs';

const app = express();
const produccion = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  throw new Error('Falta SESSION_SECRET en el archivo .env');
}

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

if (produccion) app.set('trust proxy', 1);

app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI
  }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: produccion,
    maxAge: 60 * 60 * 1000
  }
}));

async function requiereUsuario(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Iniciar sesion' });
  }

  const u = await Usuario.findById(req.session.userId);

  if (!u) {
    return res.status(401).json({ error: 'Sesion invalida' });
  }

  req.usuario = u;
  next();
}

function requiereAdmin(req, res, next) {
  if (req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Sin permiso' });
  }

  next();
}

async function actualizarRatingPelicula(peliculaId) {
  const comentariosPelicula = await Comentario.find({
    peliculaId: String(peliculaId)
  });

  if (comentariosPelicula.length === 0) {
    await Pelicula.findByIdAndUpdate(peliculaId, { rating: 0 });
    return 0;
  }

  const suma = comentariosPelicula.reduce(
      (total, comentario) => total + Number(comentario.rating),
      0
  );

  const promedio = suma / comentariosPelicula.length;
  const rating = Number(promedio.toFixed(1));

  await Pelicula.findByIdAndUpdate(peliculaId, { rating });

  return rating;
}

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: 'Demasiados intentos' }
});

app.post('/api/login', limiteLogin, async (req, res, next) => {
  const { email, password } = req.body ?? {};

  if (
      typeof email !== 'string' ||
      email.trim() === '' ||
      typeof password !== 'string' ||
      password.trim() === ''
  ) {
    return res.status(400).json({
      error: 'Completa correo y contraseña'
    });
  }

  const emailLimpio = email.trim().toLowerCase();
  const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
      emailLimpio.length > 254 ||
      !formatoEmail.test(emailLimpio)
  ) {
    return res.status(400).json({
      error: 'Ingresa un correo valido'
    });
  }

  if (password.length > 128) {
    return res.status(400).json({
      error: 'La contraseña es demasiado larga'
    });
  }

  const u = await Usuario.findOne({
    email: emailLimpio
  }).select('+passwordHash');

  const valida = u && await argon2.verify(u.passwordHash, password);

  if (!valida) {
    return res.status(401).json({
      error: 'Correo o contraseña incorrectos'
    });
  }

  req.session.regenerate(err => {
    if (err) return next(err);

    req.session.userId = String(u._id);

    req.session.save(err => {
      if (err) return next(err);

      res.status(200).json({
        _id: u._id,
        email: u.email,
        rol: u.rol,
        favoritos: u.favoritos
      });
    });
  });
});

app.post('/api/registro', async (req, res, next) => {
  const { email, password } = req.body ?? {};

  if (
      typeof email !== 'string' ||
      email.trim() === '' ||
      typeof password !== 'string' ||
      password.trim() === ''
  ) {
    return res.status(400).json({
      error: 'Completa correo y contraseña'
    });
  }

  const emailLimpio = email.trim().toLowerCase();
  const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
      emailLimpio.length > 254 ||
      !formatoEmail.test(emailLimpio)
  ) {
    return res.status(400).json({
      error: 'Ingresa un correo valido'
    });
  }

  if (password.length < 6 || password.length > 128) {
    return res.status(400).json({
      error: 'La contraseña debe tener entre 6 y 128 caracteres'
    });
  }

  const existe = await Usuario.findOne({
    email: emailLimpio
  });

  if (existe) {
    return res.status(409).json({
      error: 'El correo ya esta registrado'
    });
  }

  const passwordHash = await argon2.hash(password);

  const nuevo = await Usuario.create({
    email: emailLimpio,
    passwordHash,
    rol: 'usuario'
  });

  req.session.regenerate(err => {
    if (err) return next(err);

    req.session.userId = String(nuevo._id);

    req.session.save(err => {
      if (err) return next(err);

      res.status(201).json({
        _id: nuevo._id,
        email: nuevo.email,
        rol: nuevo.rol,
        favoritos: nuevo.favoritos
      });
    });
  });
});

function convertirYoutubeEmbed(url) {
  if (!url) return '';

  if (url.includes('youtube.com/embed/')) {
    return url;
  }

  if (url.includes('youtu.be/')) {
    const partes = url.split('youtu.be/');
    return `https://www.youtube.com/embed/${partes[1]}`;
  }

  if (url.includes('youtube.com/watch?v=')) {
    const partes = url.split('watch?v=');
    return `https://www.youtube.com/embed/${partes[1]}`;
  }

  return url;
}

app.get('/api/me', requiereUsuario, (req, res) => {
  res.json({
    _id: req.usuario._id,
    email: req.usuario.email,
    rol: req.usuario.rol,
    favoritos: req.usuario.favoritos
  });
});

app.patch(
    '/api/favoritos/:peliculaId',
    requiereUsuario,
    async (req, res) => {
      const { peliculaId } = req.params;

      if (!mongoose.isObjectIdOrHexString(peliculaId)) {
        return res.status(400).json({
          error: 'ID de pelicula invalido'
        });
      }

      const pelicula = await Pelicula.findById(peliculaId);

      if (!pelicula) {
        return res.status(404).json({
          error: 'Pelicula no encontrada'
        });
      }

      const yaEsFavorita = req.usuario.favoritos.some(
          (id) => String(id) === String(peliculaId)
      );

      if (yaEsFavorita) {
        req.usuario.favoritos = req.usuario.favoritos.filter(
            (id) => String(id) !== String(peliculaId)
        );
      } else {
        req.usuario.favoritos.push(peliculaId);
      }

      await req.usuario.save();

      res.status(200).json({
        favoritos: req.usuario.favoritos,
        esFavorita: !yaEsFavorita
      });
    }
);

app.get(
    '/api/usuarios',
    requiereUsuario,
    requiereAdmin,
    async (req, res) => {
      const usuarios = await Usuario.find()
          .select('email rol createdAt')
          .sort({ email: 1 });

      res.json(usuarios);
    }
);

app.patch(
    '/api/usuarios/:usuarioId/rol',
    requiereUsuario,
    requiereAdmin,
    async (req, res) => {
      const { rol } = req.body ?? {};

      if (!['usuario', 'admin'].includes(rol)) {
        return res.status(400).json({ error: 'Rol invalido' });
      }

      if (!mongoose.isObjectIdOrHexString(req.params.usuarioId)) {
        return res.status(400).json({ error: 'ID invalido' });
      }

      const usuario = await Usuario.findById(req.params.usuarioId);

      if (!usuario) {
        return res.status(404).json({
          error: 'Usuario no encontrado'
        });
      }

      usuario.rol = rol;
      await usuario.save();

      res.json({
        _id: usuario._id,
        email: usuario.email,
        rol: usuario.rol
      });
    }
);

app.post('/api/logout', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);

    res.clearCookie('sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: produccion
    });

    res.status(204).end();
  });
});

app.get('/api/comentarios', async (req, res) => {
  const comentarios = await Comentario.find()
      .sort({ createdAt: -1 });

  res.json(comentarios);
});

app.post('/api/comentarios', requiereUsuario, async (req, res) => {
  const { peliculaId, texto, rating } = req.body ?? {};

  if (
      !peliculaId ||
      typeof texto !== 'string' ||
      !texto.trim() ||
      texto.trim().length > 1000 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
  ) {
    return res.status(400).json({
      error: 'Datos de comentario invalidos'
    });
  }

  if (!mongoose.isObjectIdOrHexString(peliculaId)) {
    return res.status(400).json({
      error: 'ID de pelicula invalido'
    });
  }

  const pelicula = await Pelicula.findById(peliculaId);

  if (!pelicula) {
    return res.status(404).json({
      error: 'Pelicula no encontrada'
    });
  }

  const nuevo = await Comentario.create({
    peliculaId: String(peliculaId),
    usuario: req.usuario.email.split('@')[0],
    texto: texto.trim(),
    rating,
    fecha: new Date().toLocaleDateString(),
    usuarioId: req.usuario._id
  });

  await actualizarRatingPelicula(peliculaId);

  res.status(201).json(nuevo);
});

app.delete(
    '/api/comentarios/:comentarioId',
    requiereUsuario,
    async (req, res) => {
      const { comentarioId } = req.params;

      if (!mongoose.isObjectIdOrHexString(comentarioId)) {
        return res.status(400).json({
          error: 'ID invalido'
        });
      }

      const comentario = await Comentario.findById(comentarioId);

      if (!comentario) {
        return res.status(404).json({
          error: 'Comentario no encontrado'
        });
      }

      const esAdmin = req.usuario.rol === 'admin';

      const esAutor =
          comentario.usuarioId &&
          String(comentario.usuarioId) ===
          String(req.usuario._id);

      if (!esAdmin && !esAutor) {
        return res.status(403).json({
          error: 'No puedes eliminar este comentario'
        });
      }

      const peliculaId = comentario.peliculaId;

      await comentario.deleteOne();
      await actualizarRatingPelicula(peliculaId);

      res.status(204).end();
    }
);

app.param('id', (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({
      error: 'ID invalido'
    });
  }

  next();
});

app.get('/api/salud', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/peliculas', async (req, res) => {
  const peliculas = await Pelicula.find();
  res.json(peliculas);
});

app.get('/api/peliculas/:id', async (req, res) => {
  const pelicula = await Pelicula.findById(req.params.id);

  if (!pelicula) {
    return res.status(404).json({
      error: 'No existe'
    });
  }

  res.json(pelicula);
});

app.post(
    '/api/peliculas',
    requiereUsuario,
    requiereAdmin,
    async (req, res) => {
      try {
        const {
          title,
          genres,
          year,
          posterUrl,
          trailerUrl,
          description
        } = req.body ?? {};

        if (
            typeof title !== 'string' ||
            !title.trim()
        ) {
          return res.status(400).json({
            error: 'Titulo invalido'
          });
        }

        if (!Array.isArray(genres)) {
          return res.status(400).json({
            error: 'Los generos deben enviarse como una lista'
          });
        }

        const generosLimpios = genres
            .filter(
                (genero) =>
                    typeof genero === 'string'
            )
            .map((genero) => genero.trim())
            .filter(Boolean);

        if (
            generosLimpios.length < 1 ||
            generosLimpios.length > 3
        ) {
          return res.status(400).json({
            error: 'Una pelicula debe tener entre 1 y 3 generos'
          });
        }

        if (!Number.isInteger(Number(year))) {
          return res.status(400).json({
            error: 'Año invalido'
          });
        }

        if (
            typeof posterUrl !== 'string' ||
            !posterUrl.trim()
        ) {
          return res.status(400).json({
            error: 'Poster invalido'
          });
        }

        const nueva = await Pelicula.create({
          title: title.trim(),
          genres: generosLimpios,
          year: Number(year),
          posterUrl: posterUrl.trim(),
          trailerUrl: convertirYoutubeEmbed(
              trailerUrl
          ),
          description:
              typeof description === 'string'
                  ? description.trim()
                  : ''
        });

        res.status(201).json(nueva);
      } catch (err) {
        console.error(
            'Error al crear pelicula:',
            err
        );

        res.status(400).json({
          error:
              err.message ||
              'Error al crear pelicula'
        });
      }
    }
);

app.patch(
    '/api/peliculas/:id',
    requiereUsuario,
    requiereAdmin,
    async (req, res) => {
      try {
        const pelicula = await Pelicula.findById(
            req.params.id
        );

        if (!pelicula) {
          return res.status(404).json({
            error: 'No existe'
          });
        }

        const {
          title,
          genres,
          year,
          posterUrl,
          trailerUrl,
          description
        } = req.body ?? {};

        if (title !== undefined) {
          if (
              typeof title !== 'string' ||
              !title.trim()
          ) {
            return res.status(400).json({
              error: 'Titulo invalido'
            });
          }

          pelicula.title = title.trim();
        }

        if (genres !== undefined) {
          if (!Array.isArray(genres)) {
            return res.status(400).json({
              error: 'Los generos deben enviarse como una lista'
            });
          }

          const generosLimpios = genres
              .filter(
                  (genero) =>
                      typeof genero === 'string'
              )
              .map((genero) => genero.trim())
              .filter(Boolean);

          if (
              generosLimpios.length < 1 ||
              generosLimpios.length > 3
          ) {
            return res.status(400).json({
              error: 'Una pelicula debe tener entre 1 y 3 generos'
            });
          }

          pelicula.genres = generosLimpios;
        }

        if (year !== undefined) {
          if (!Number.isInteger(Number(year))) {
            return res.status(400).json({
              error: 'Año invalido'
            });
          }

          pelicula.year = Number(year);
        }

        if (posterUrl !== undefined) {
          if (
              typeof posterUrl !== 'string' ||
              !posterUrl.trim()
          ) {
            return res.status(400).json({
              error: 'Poster invalido'
            });
          }

          pelicula.posterUrl = posterUrl.trim();
        }

        if (trailerUrl !== undefined) {
          pelicula.trailerUrl =
              convertirYoutubeEmbed(trailerUrl);
        }

        if (description !== undefined) {
          pelicula.description =
              typeof description === 'string'
                  ? description.trim()
                  : '';
        }

        await pelicula.save();

        res.status(200).json(pelicula);
      } catch (err) {
        console.error(
            'Error al actualizar pelicula:',
            err
        );

        res.status(400).json({
          error:
              err.message ||
              'Error al actualizar pelicula'
        });
      }
    }
);

app.delete(
    '/api/peliculas/:id',
    requiereUsuario,
    requiereAdmin,
    async (req, res) => {
      try {
        const pelicula = await Pelicula.findById(
            req.params.id
        );

        if (!pelicula) {
          return res.status(404).json({
            error: 'No existe'
          });
        }

        await Promise.all([
          Comentario.deleteMany({
            peliculaId: String(req.params.id)
          }),
          Usuario.updateMany(
              { favoritos: req.params.id },
              {
                $pull: {
                  favoritos: req.params.id
                }
              }
          )
        ]);

        await pelicula.deleteOne();

        res.status(204).end();
      } catch (err) {
        console.error(
            'Error al eliminar pelicula:',
            err
        );

        res.status(400).json({
          error:
              err.message ||
              'Error al eliminar pelicula'
        });
      }
    }
);

app.delete(
    '/api/admin/vaciar-contenido',
    requiereUsuario,
    requiereAdmin,
    async (req, res) => {
      try {
        const [
          peliculasEliminadas,
          comentariosEliminados
        ] = await Promise.all([
          Pelicula.deleteMany({}),
          Comentario.deleteMany({})
        ]);

        await Usuario.updateMany(
            {},
            {
              $set: {
                favoritos: []
              }
            }
        );

        res.json({
          ok: true,
          peliculasEliminadas:
          peliculasEliminadas.deletedCount,
          comentariosEliminados:
          comentariosEliminados.deletedCount
        });
      } catch (err) {
        console.error(
            'Error al vaciar contenido:',
            err
        );

        res.status(500).json({
          error: 'No se pudo vaciar el contenido'
        });
      }
    }
);

app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada'
  });
});

app.use((err, req, res, next) => {
  const entrada =
      ['ValidationError', 'CastError'].includes(
          err.name
      ) ||
      err.type === 'entity.parse.failed';

  res.status(entrada ? 400 : 500).json({
    error:
        entrada
            ? 'Datos invalidos'
            : 'Error interno'
  });
});

await mongoose.connect(process.env.MONGODB_URI);

console.log('Conectado exitosamente a MongoDB');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(
      `Servidor escuchando en http://localhost:${PORT}`
  );
});