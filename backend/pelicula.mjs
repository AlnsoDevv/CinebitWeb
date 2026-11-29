import mongoose from 'mongoose';

const esquema = new mongoose.Schema({
    title: {
        type: String, required: true, trim: true, minlength: 1, maxlength: 100
    }, genres: {
        type: [String], required: true, validate: {
            validator: (genres) => genres.length >= 1 && genres.length <= 3,
            message: 'Una película debe tener entre 1 y 3 géneros'
        }
    }, year: {
        type: Number, required: true
    }, rating: {
        type: Number, default: 0, min: 0, max: 5
    }, posterUrl: {
        type: String, required: true, trim: true
    }, trailerUrl: {
        type: String, default: '', trim: true
    }, description: {
        type: String, trim: true, default: ''
    }, tmdbId: {
        type: Number, unique: true, sparse: true
    }
}, {timestamps: true});

export const Pelicula = mongoose.model('Pelicula', esquema, 'peliculas');