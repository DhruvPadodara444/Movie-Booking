import express from 'express'
import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import cloudinary from '../config/cloudinary.js'
import { createMovie, deleteMovie, getMovieById, getMovies } from '../controllers/moviesController.js'

const movieRouter = express.Router()

const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: 'movie-booking',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    },
});

const upload = multer({ storage }).fields([
    { name: "poster", maxCount: 1 },
    { name: "ltThumbnail", maxCount: 1 },
    { name: "castFiles", maxCount: 20 },
    { name: "directorFiles", maxCount: 20 },
    { name: "producerFiles", maxCount: 20 },
    { name: "ltDirectorFiles", maxCount: 20 },
    { name: "ltProducerFiles", maxCount: 20 },
    { name: "ltSingerFiles", maxCount: 20 },
]);

movieRouter.post('/', upload, createMovie)
movieRouter.get('/', getMovies)
movieRouter.get('/:id', getMovieById)
movieRouter.delete('/:id', deleteMovie)

export default movieRouter