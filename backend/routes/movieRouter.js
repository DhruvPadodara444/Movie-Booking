// import express from 'express'
// import multer from 'multer'
// import path from 'path'
// import { createMovie, deleteMovie, getMovieById, getMovies } from '../controllers/moviesController.js'

// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         cb(null, path.join(process.cwd(), 'uploads'))
//     },
//     filename: (req, file, cb) => {
//         const unique = Date.now() + '-' + Math.round(Math.random() * 1e5)
//         const ext = path.extname(file.originalname)
//         cb(null, `movie-${unique}${ext}`)
//     },

// })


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

// const upload = multer({ storage }).fields([
//     { name: "poster", maxCount: 1 },
//     { name: "trailerUrl", maxCount: 1 },
//     { name: "videoUrl", maxCount: 1 },
//     { name: "ltThumbnail", maxCount: 1 },
//     { name: "castFiles", maxCount: 20 },
//     { name: "directorFiles", maxCount: 20 },
//     { name: "producerFiles", maxCount: 20 },
//     { name: "ltDirectorFiles", maxCount: 20 },
//     { name: "ltProducerFiles", maxCount: 20 },
//     { name: "ltSingerFiles", maxCount: 20 },
// ])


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