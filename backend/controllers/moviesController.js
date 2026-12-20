// import mongoose from "mongoose";
// import Movie from "../models/movieModel.js";
// import path from 'path'
// import fs from 'fs'

// // const API_BASE = ' http://localhost:5000';

// const API_BASE = process.env.API_BASE_URL || 'http://localhost:5000';

// /* ---------------------- small helpers ---------------------- */
// // Builds a full upload URL from a filename or returns null if invalid
// const getUploadUrl = (val) => {
//     if (!val) return null;
//     if (typeof val === "string" && /^(https?:\/\/)/.test(val)) return val;
//     const cleaned = String(val).replace(/^uploads\//, "");
//     if (!cleaned) return null;
//     return `${API_BASE}/uploads/${cleaned}`;
// };

// // Extracts the filename from a URL or upload path
// const extractFilenameFromUrl = (u) => {
//     if (!u || typeof u !== "string") return null;
//     const parts = u.split("/uploads/");
//     if (parts[1]) return parts[1];
//     if (u.startsWith("uploads/")) return u.replace(/^uploads\//, "");
//     return /^[^\/]+\.[a-zA-Z0-9]+$/.test(u) ? u : null;
// };

// // Deletes a file from the uploads folder if it exists
// const tryUnlinkUploadUrl = (urlOrFilename) => {
//     const fn = extractFilenameFromUrl(urlOrFilename);
//     if (!fn) return;
//     const filepath = path.join(process.cwd(), "uploads", fn);
//     fs.unlink(filepath, (err) => {
//         if (err) console.warn("Failed to unlink file", filepath, err?.message || err);
//     });
// };

// // Safely parses JSON and returns null on failure
// const safeParseJSON = (v) => {
//     if (!v) return null;
//     if (typeof v === "object") return v;
//     try { return JSON.parse(v); } catch { return null; }
// };

// // Normalizes a person file value to a simple filename
// const normalizeLatestPersonFilename = (value) => {
//     if (!value) return null;
//     if (typeof value === "string") {
//         const fn = extractFilenameFromUrl(value);
//         return fn || value;
//     }
//     if (typeof value === "object") {
//         const candidate = value.filename || value.path || value.url || value.file || value.image || value.preview || null;
//         return candidate ? normalizeLatestPersonFilename(candidate) : null;
//     }
//     return null;
// };

// // Converts a person object into a {name, role, preview} format
// const personToPreview = (p) => {
//     if (!p) return { name: "", role: "", preview: null };
//     const candidate = p.preview || p.file || p.image || p.url || null;
//     return { name: p.name || "", role: p.role || "", preview: candidate ? getUploadUrl(candidate) : null };
// };

// /* ---------------------- shared transformers ---------------------- */
// const buildLatestTrailerPeople = (arr = []) =>
//     (arr || []).map((p) => ({
//         name: (p && p.name) || "",
//         role: (p && p.role) || "",
//         file: normalizeLatestPersonFilename(p && (p.file || p.preview || p.url || p.image))
//     }));

// const enrichLatestTrailerForOutput = (lt = {}) => {
//     const copy = { ...lt };
//     copy.thumbnail = copy.thumbnail ? getUploadUrl(copy.thumbnail) : copy.thumbnail || null;
//     const mapPerson = (p) => {
//         const c = { ...(p || {}) };
//         c.preview = c.file ? getUploadUrl(c.file) : (c.preview ? getUploadUrl(c.preview) : null);
//         c.name = c.name || "";
//         c.role = c.role || "";
//         return c;
//     };
//     copy.directors = (copy.directors || []).map(mapPerson);
//     copy.producers = (copy.producers || []).map(mapPerson);
//     copy.singers = (copy.singers || []).map(mapPerson);
//     return copy;
// };

// const normalizeItemForOutput = (it = {}) => {
//     const obj = { ...it };
//     obj.thumbnail = it.latestTrailer?.thumbnail ? getUploadUrl(it.latestTrailer.thumbnail) : (it.poster ? getUploadUrl(it.poster) : null);
//     obj.trailerUrl = it.trailerUrl || (it.latestTrailer?.url || it.latestTrailer?.videoId) || null;

//     if (it.type === "latestTrailers" && it.latestTrailer) {
//         const lt = it.latestTrailer;
//         obj.genres = obj.genres || lt.genres || [];
//         obj.year = obj.year || lt.year || null;
//         obj.rating = obj.rating || lt.rating || null;
//         obj.duration = obj.duration || lt.duration || null;
//         obj.description = obj.description || lt.description || lt.excerpt || "";
//     }

//     obj.cast = (it.cast || []).map(personToPreview);
//     obj.directors = (it.directors || []).map(personToPreview);
//     obj.producers = (it.producers || []).map(personToPreview);

//     if (it.latestTrailer) obj.latestTrailer = enrichLatestTrailerForOutput(it.latestTrailer);

//     // NEW: include auditorium in normalized output (keep null if not present)
//     obj.auditorium = it.auditorium || null;

//     return obj;
// };

// // CREATE A MOVIE
// export async function createMovie(req, res) {
//     try {
//         const body = req.body || {}

//         const posterUrl = req.files?.poster?.[0]?.filename ? getUploadUrl(req.files.poster[0].filename) : (body.poster || null);
//         const trailerUrl = req.files?.trailerUrl?.[0]?.filename ? getUploadUrl(req.files.trailerUrl[0].filename) : (body.trailerUrl || null);
//         const videoUrl = req.files?.videoUrl?.[0]?.filename ? getUploadUrl(req.files.videoUrl[0].filename) : (body.videoUrl || null);

//         const categories = safeParseJSON(body.categories) || (body.categories ? String(body.categories).split(",").map(s => s.trim()).filter(Boolean) : []);
//         const slots = safeParseJSON(body.slots) || [];
//         const seatPrices = safeParseJSON(body.seatPrices) || { standard: Number(body.standard || 0), recliner: Number(body.recliner || 0) };

//         const cast = safeParseJSON(body.cast) || [];
//         const directors = safeParseJSON(body.directors) || [];
//         const producers = safeParseJSON(body.producers) || [];

//         const attachFiles = (filesArrName, targetArr, toFilename = (f) => getUploadUrl(f)) => {
//             if (!req.files?.[filesArrName]) return;
//             req.files[filesArrName].forEach((file, idx) => {
//                 if (targetArr[idx]) targetArr[idx].file = toFilename(file.filename);
//                 else targetArr[idx] = { name: "", file: toFilename(file.filename) };
//             });
//         };
//         attachFiles("castFiles", cast);
//         attachFiles("directorFiles", directors);
//         attachFiles("producerFiles", producers);

//         // latest trailer
//         const latestTrailerBody = safeParseJSON(body.latestTrailer) || {};
//         if (req.files?.ltThumbnail?.[0]?.filename) latestTrailerBody.thumbnail = req.files.ltThumbnail[0].filename;
//         else if (body.ltThumbnail) {
//             const fn = extractFilenameFromUrl(body.ltThumbnail);
//             latestTrailerBody.thumbnail = fn ? fn : body.ltThumbnail;
//         }
//         if (body.ltVideoUrl) latestTrailerBody.videoId = body.ltVideoUrl;
//         if (body.ltUrl) latestTrailerBody.url = body.ltUrl;
//         if (body.ltTitle) latestTrailerBody.title = body.ltTitle;

//         latestTrailerBody.directors = latestTrailerBody.directors || [];
//         latestTrailerBody.producers = latestTrailerBody.producers || [];
//         latestTrailerBody.singers = latestTrailerBody.singers || [];

//         const attachLtFiles = (fieldName, arrName) => {
//             if (!req.files?.[fieldName]) return;
//             req.files[fieldName].forEach((file, idx) => {
//                 const filename = file.filename;
//                 if (latestTrailerBody[arrName][idx]) latestTrailerBody[arrName][idx].file = filename;
//                 else latestTrailerBody[arrName][idx] = { name: "", file: filename };
//             });
//         };
//         attachLtFiles("ltDirectorFiles", "directors");
//         attachLtFiles("ltProducerFiles", "producers");
//         attachLtFiles("ltSingerFiles", "singers");

//         latestTrailerBody.directors = buildLatestTrailerPeople(latestTrailerBody.directors);
//         latestTrailerBody.producers = buildLatestTrailerPeople(latestTrailerBody.producers);
//         latestTrailerBody.singers = buildLatestTrailerPeople(latestTrailerBody.singers);

//         const auditoriumValue = (typeof body.auditorium === "string" && body.auditorium.trim()) ? String(body.auditorium).trim() : "Audi 1";

//         const doc = new Movie({
//             _id: new mongoose.Types.ObjectId(),
//             type: body.type || "normal",
//             movieName: body.movieName || body.title || "",
//             categories,
//             poster: posterUrl,
//             trailerUrl,
//             videoUrl,
//             rating: Number(body.rating) || 0,
//             duration: Number(body.duration) || 0,
//             slots,
//             seatPrices,
//             cast,
//             directors,
//             producers,
//             story: body.story || "",
//             latestTrailer: latestTrailerBody,
//             auditorium: auditoriumValue,
//         });

//         const saved = await doc.save()
//         return res.status(201).json({
//             success: true,
//             message: 'Movie created.',
//             data: saved
//         })
//     }
//     catch (err) {
//         console.log('CreateMovie Error:', err)
//         return res.status(500).json({
//             success: false,
//             message: 'Server Error'
//         })
//     }
// }

// // GETMOVIES (ALL)
// export async function getMovies(req, res) {
//     try {
//         const { category, type, sort = '-createdAt', page = 1, limit = 1000, search, latestTrailers } = req.query
//         let filter = {}

//         if (typeof category === "string" && category.trim()) filter.categories = { $in: [category.trim()] };
//         if (typeof type === "string" && type.trim()) filter.type = type.trim();
//         if (typeof search === "string" && search.trim()) {
//             const q = search.trim();
//             filter.$or = [
//                 { movieName: { $regex: q, $options: "i" } },
//                 { "latestTrailer.title": { $regex: q, $options: "i" } },
//                 { story: { $regex: q, $options: "i" } },
//             ];
//         }
//         if (latestTrailers && String(latestTrailers).toLowerCase() !== 'false') {
//             filter = Object.keys(filter).length === 0 ? {
//                 type: 'latestTrailers'
//             } : {
//                 $and: [filter, { type: 'latestTrailers' }]
//             }
//         }

//         const pg = Math.max(1, parseInt(page, 10) || 1);
//         const lim = Math.min(200, parseInt(limit, 10) || 12);
//         const skip = (pg - 1) * lim;

//         const total = await Movie.countDocuments(filter); //total number of movies
//         const items = await Movie.find(filter).sort(sort).skip(skip).limit(lim).lean();

//         const normalized = (items || []).map(normalizeItemForOutput)
//         return res.json({
//             success: true,
//             total,
//             page: pg,
//             limit: lim,
//             items: normalized
//         })
//     }
//     catch (err) {
//         console.log('Getmovies Error:', err)
//         return res.status(500).json({
//             success: false,
//             message: 'Server Error'
//         })
//     }
// }


// // GET A MOVIE USING ID
// export async function getMovieById(req, res) {
//     try {
//         const { id } = req.params
//         if (!id) return res.status(400).json({
//             success: false,
//             message: 'ID is required.'
//         })

//         const item = await Movie.findById(id).lean()
//         if (!item) return res.status(404).json({
//             success: false,
//             message: 'Movie not found'
//         })

//         const obj = normalizeItemForOutput(item)

//         if (item.type === "latestTrailers" && item.latestTrailer) {
//             const lt = item.latestTrailer;
//             obj.genres = obj.genres || lt.genres || [];
//             obj.year = obj.year || lt.year || null;
//             obj.rating = obj.rating || lt.rating || null;
//             obj.duration = obj.duration || lt.duration || null;
//             obj.description = obj.description || lt.description || lt.excerpt || obj.description || "";
//         }
//         return res.json({
//             success: true,
//             item: obj
//         })
//     }
//     catch (err) {
//         console.log('GetmoviesById Error:', err)
//         return res.status(500).json({
//             success: false,
//             message: 'Server Error'
//         })
//     }
// }

// // DELETE A MOVIE AND UNLINK THE IMG

// export async function deleteMovie(req, res) {
//     try {
//         const { id } = req.params
//         if (!id) return res.status(400).json({
//             success: false,
//             message: 'ID is required.'
//         })

//         const m = await Movie.findById(id)
//         if (!m) return res.status(404).json({
//             success: false,
//             message: 'Movie not found'
//         })

//         // unlink main assets
//         if (m.poster) tryUnlinkUploadUrl(m.poster);
//         if (m.latestTrailer && m.latestTrailer.thumbnail) tryUnlinkUploadUrl(m.latestTrailer.thumbnail);

//         [(m.cast || []), (m.directors || []), (m.producers || [])].forEach(arr =>
//             arr.forEach(p => { if (p && p.file) tryUnlinkUploadUrl(p.file); })
//         );

//         if (m.latestTrailer) {
//             ([...(m.latestTrailer.directors || []), ...(m.latestTrailer.producers || []), ...(m.latestTrailer.singers || [])])
//                 .forEach(p => { if (p && p.file) tryUnlinkUploadUrl(p.file); });
//         }

//         await Movie.findByIdAndDelete(id)
//         return res.json({
//             success: true,
//             message: 'Movie Deleted.'
//         })
//     }
//     catch (err) {
//         console.log('DeleteMovie Error:', err)
//         return res.status(500).json({
//             success: false,
//             message: 'Server Error'
//         })
//     }
// }

// export default { createMovie, getMovies, getMovieById, deleteMovie }





import mongoose from "mongoose";
import Movie from "../models/movieModel.js";
import path from "path";
import fs from "fs";

const API_BASE = (
    process.env.API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

/* ---------------------- SMALL HELPERS ---------------------- */

// Builds a full URL from a local filename.
// Existing full URLs are returned unchanged.
const getUploadUrl = (val) => {
    if (!val) return null;

    if (typeof val === "string" && /^https?:\/\//i.test(val)) {
        return val;
    }

    const cleaned = String(val).replace(/^uploads\//, "");

    if (!cleaned) return null;

    return `${API_BASE}/uploads/${cleaned}`;
};

// Gets the URL returned by Cloudinary or the local disk storage.
const getUploadedFileUrl = (file) => {
    if (!file) return null;

    // CloudinaryStorage returns the uploaded URL in path.
    if (file.path && /^https?:\/\//i.test(file.path)) {
        return file.path;
    }

    if (file.secure_url && /^https?:\/\//i.test(file.secure_url)) {
        return file.secure_url;
    }

    if (file.url && /^https?:\/\//i.test(file.url)) {
        return file.url;
    }

    // Local multer diskStorage fallback.
    return getUploadUrl(file.filename);
};

// Extracts a local filename from an old URL or upload path.
const extractFilenameFromUrl = (value) => {
    if (!value || typeof value !== "string") return null;

    const parts = value.split("/uploads/");

    if (parts[1]) return parts[1];

    if (value.startsWith("uploads/")) {
        return value.replace(/^uploads\//, "");
    }

    return /^[^/]+\.[a-zA-Z0-9]+$/.test(value) ? value : null;
};

// Deletes only local files.
// Cloudinary URLs are intentionally ignored here.
const tryUnlinkUploadUrl = (urlOrFilename) => {
    const filename = extractFilenameFromUrl(urlOrFilename);

    if (!filename) return;

    const filepath = path.join(process.cwd(), "uploads", filename);

    fs.unlink(filepath, (err) => {
        if (err) {
            console.warn(
                "Failed to unlink local upload:",
                filepath,
                err?.message || err
            );
        }
    });
};

// Safely parses JSON.
const safeParseJSON = (value) => {
    if (!value) return null;

    if (typeof value === "object") return value;

    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
};

// Normalizes a person image value.
// Full Cloudinary URLs remain unchanged.
const normalizeLatestPersonFilename = (value) => {
    if (!value) return null;

    if (typeof value === "string") {
        const filename = extractFilenameFromUrl(value);
        return filename || value;
    }

    if (typeof value === "object") {
        const candidate =
            value.filename ||
            value.path ||
            value.secure_url ||
            value.url ||
            value.file ||
            value.image ||
            value.preview ||
            null;

        return candidate
            ? normalizeLatestPersonFilename(candidate)
            : null;
    }

    return null;
};

// Converts a person object into a preview format.
const personToPreview = (person) => {
    if (!person) {
        return {
            name: "",
            role: "",
            preview: null,
        };
    }

    const candidate =
        person.preview ||
        person.file ||
        person.image ||
        person.url ||
        null;

    return {
        name: person.name || "",
        role: person.role || "",
        preview: candidate ? getUploadUrl(candidate) : null,
    };
};

/* ---------------------- SHARED TRANSFORMERS ---------------------- */

const buildLatestTrailerPeople = (arr = []) =>
    (arr || []).map((person) => ({
        name: person?.name || "",
        role: person?.role || "",
        file: normalizeLatestPersonFilename(
            person?.file ||
            person?.preview ||
            person?.url ||
            person?.image
        ),
    }));

const enrichLatestTrailerForOutput = (latestTrailer = {}) => {
    const copy = { ...latestTrailer };

    copy.thumbnail = copy.thumbnail
        ? getUploadUrl(copy.thumbnail)
        : null;

    const mapPerson = (person) => {
        const copyPerson = { ...(person || {}) };

        copyPerson.preview = copyPerson.file
            ? getUploadUrl(copyPerson.file)
            : copyPerson.preview
                ? getUploadUrl(copyPerson.preview)
                : null;

        copyPerson.name = copyPerson.name || "";
        copyPerson.role = copyPerson.role || "";

        return copyPerson;
    };

    copy.directors = (copy.directors || []).map(mapPerson);
    copy.producers = (copy.producers || []).map(mapPerson);
    copy.singers = (copy.singers || []).map(mapPerson);

    return copy;
};

const normalizeItemForOutput = (item = {}) => {
    const obj = { ...item };

    obj.thumbnail = item.latestTrailer?.thumbnail
        ? getUploadUrl(item.latestTrailer.thumbnail)
        : item.poster
            ? getUploadUrl(item.poster)
            : null;

    obj.trailerUrl =
        item.trailerUrl ||
        item.latestTrailer?.url ||
        item.latestTrailer?.videoId ||
        null;

    if (item.type === "latestTrailers" && item.latestTrailer) {
        const latestTrailer = item.latestTrailer;

        obj.genres = obj.genres || latestTrailer.genres || [];
        obj.year = obj.year || latestTrailer.year || null;
        obj.rating = obj.rating || latestTrailer.rating || null;
        obj.duration = obj.duration || latestTrailer.duration || null;

        obj.description =
            obj.description ||
            latestTrailer.description ||
            latestTrailer.excerpt ||
            "";
    }

    obj.cast = (item.cast || []).map(personToPreview);
    obj.directors = (item.directors || []).map(personToPreview);
    obj.producers = (item.producers || []).map(personToPreview);

    if (item.latestTrailer) {
        obj.latestTrailer = enrichLatestTrailerForOutput(
            item.latestTrailer
        );
    }

    obj.auditorium = item.auditorium || null;

    return obj;
};

/* ---------------------- CREATE A MOVIE ---------------------- */

export async function createMovie(req, res) {
    try {
        const body = req.body || {};
        const files = req.files || {};

        // Main uploaded files.
        const posterUrl = files.poster?.[0]
            ? getUploadedFileUrl(files.poster[0])
            : body.poster || null;

        // These are normally external video URLs from the admin form.
        // If actual files are supplied, their uploaded URLs are used.
        const trailerUrl = files.trailerUrl?.[0]
            ? getUploadedFileUrl(files.trailerUrl[0])
            : body.trailerUrl || null;

        const videoUrl = files.videoUrl?.[0]
            ? getUploadedFileUrl(files.videoUrl[0])
            : body.videoUrl || null;

        const categories =
            safeParseJSON(body.categories) ||
            (
                body.categories
                    ? String(body.categories)
                        .split(",")
                        .map((value) => value.trim())
                        .filter(Boolean)
                    : []
            );

        const slots = safeParseJSON(body.slots) || [];

        const seatPrices =
            safeParseJSON(body.seatPrices) || {
                standard: Number(body.standard || 0),
                recliner: Number(body.recliner || 0),
            };

        const cast = safeParseJSON(body.cast) || [];
        const directors = safeParseJSON(body.directors) || [];
        const producers = safeParseJSON(body.producers) || [];

        // Attach uploaded images to people.
        const attachFiles = (fieldName, targetArray) => {
            if (!files[fieldName]) return;

            files[fieldName].forEach((file, index) => {
                const fileUrl = getUploadedFileUrl(file);

                if (targetArray[index]) {
                    targetArray[index].file = fileUrl;
                } else {
                    targetArray[index] = {
                        name: "",
                        file: fileUrl,
                    };
                }
            });
        };

        attachFiles("castFiles", cast);
        attachFiles("directorFiles", directors);
        attachFiles("producerFiles", producers);

        // Latest trailer data.
        const latestTrailerBody =
            safeParseJSON(body.latestTrailer) || {};

        if (files.ltThumbnail?.[0]) {
            latestTrailerBody.thumbnail = getUploadedFileUrl(
                files.ltThumbnail[0]
            );
        } else if (body.ltThumbnail) {
            latestTrailerBody.thumbnail = body.ltThumbnail;
        }

        if (body.ltVideoUrl) {
            latestTrailerBody.videoId = body.ltVideoUrl;
        }

        if (body.ltUrl) {
            latestTrailerBody.url = body.ltUrl;
        }

        if (body.ltTitle) {
            latestTrailerBody.title = body.ltTitle;
        }

        latestTrailerBody.directors =
            latestTrailerBody.directors || [];

        latestTrailerBody.producers =
            latestTrailerBody.producers || [];

        latestTrailerBody.singers =
            latestTrailerBody.singers || [];

        // Attach latest-trailer people images.
        const attachLatestTrailerFiles = (fieldName, arrayName) => {
            if (!files[fieldName]) return;

            files[fieldName].forEach((file, index) => {
                const fileUrl = getUploadedFileUrl(file);

                if (latestTrailerBody[arrayName][index]) {
                    latestTrailerBody[arrayName][index].file = fileUrl;
                } else {
                    latestTrailerBody[arrayName][index] = {
                        name: "",
                        file: fileUrl,
                    };
                }
            });
        };

        attachLatestTrailerFiles(
            "ltDirectorFiles",
            "directors"
        );

        attachLatestTrailerFiles(
            "ltProducerFiles",
            "producers"
        );

        attachLatestTrailerFiles(
            "ltSingerFiles",
            "singers"
        );

        latestTrailerBody.directors = buildLatestTrailerPeople(
            latestTrailerBody.directors
        );

        latestTrailerBody.producers = buildLatestTrailerPeople(
            latestTrailerBody.producers
        );

        latestTrailerBody.singers = buildLatestTrailerPeople(
            latestTrailerBody.singers
        );

        const auditoriumValue =
            typeof body.auditorium === "string" &&
            body.auditorium.trim()
                ? body.auditorium.trim()
                : "Audi 1";

        const doc = new Movie({
            _id: new mongoose.Types.ObjectId(),
            type: body.type || "normal",
            movieName: body.movieName || body.title || "",
            categories,
            poster: posterUrl,
            trailerUrl,
            videoUrl,
            rating: Number(body.rating) || 0,
            duration: Number(body.duration) || 0,
            slots,
            seatPrices,
            cast,
            directors,
            producers,
            story: body.story || "",
            latestTrailer: latestTrailerBody,
            auditorium: auditoriumValue,
        });

        const saved = await doc.save();

        return res.status(201).json({
            success: true,
            message: "Movie created.",
            data: saved,
        });
    } catch (err) {
        console.error("CreateMovie Error:", err);

        return res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
}

/* ---------------------- GET ALL MOVIES ---------------------- */

export async function getMovies(req, res) {
    try {
        const {
            category,
            type,
            sort = "-createdAt",
            page = 1,
            limit = 1000,
            search,
            latestTrailers,
        } = req.query;

        let filter = {};

        if (typeof category === "string" && category.trim()) {
            filter.categories = { $in: [category.trim()] };
        }

        if (typeof type === "string" && type.trim()) {
            filter.type = type.trim();
        }

        if (typeof search === "string" && search.trim()) {
            const query = search.trim();

            filter.$or = [
                { movieName: { $regex: query, $options: "i" } },
                {
                    "latestTrailer.title": {
                        $regex: query,
                        $options: "i",
                    },
                },
                { story: { $regex: query, $options: "i" } },
            ];
        }

        if (
            latestTrailers &&
            String(latestTrailers).toLowerCase() !== "false"
        ) {
            filter =
                Object.keys(filter).length === 0
                    ? { type: "latestTrailers" }
                    : {
                        $and: [
                            filter,
                            { type: "latestTrailers" },
                        ],
                    };
        }

        const pg = Math.max(1, parseInt(page, 10) || 1);
        const lim = Math.min(200, parseInt(limit, 10) || 12);
        const skip = (pg - 1) * lim;

        const total = await Movie.countDocuments(filter);

        const items = await Movie.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(lim)
            .lean();

        const normalized = (items || []).map(
            normalizeItemForOutput
        );

        return res.json({
            success: true,
            total,
            page: pg,
            limit: lim,
            items: normalized,
        });
    } catch (err) {
        console.error("GetMovies Error:", err);

        return res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
}

/* ---------------------- GET MOVIE BY ID ---------------------- */

export async function getMovieById(req, res) {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "ID is required.",
            });
        }

        const item = await Movie.findById(id).lean();

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        const obj = normalizeItemForOutput(item);

        if (item.type === "latestTrailers" && item.latestTrailer) {
            const latestTrailer = item.latestTrailer;

            obj.genres = obj.genres || latestTrailer.genres || [];
            obj.year = obj.year || latestTrailer.year || null;
            obj.rating = obj.rating || latestTrailer.rating || null;
            obj.duration = obj.duration || latestTrailer.duration || null;

            obj.description =
                obj.description ||
                latestTrailer.description ||
                latestTrailer.excerpt ||
                "";
        }

        return res.json({
            success: true,
            item: obj,
        });
    } catch (err) {
        console.error("GetMovieById Error:", err);

        return res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
}

/* ---------------------- DELETE A MOVIE ---------------------- */

export async function deleteMovie(req, res) {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "ID is required.",
            });
        }

        const movie = await Movie.findById(id);

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found",
            });
        }

        // Delete local assets only.
        // Cloudinary URLs are not deleted by this function.

        if (movie.poster) {
            tryUnlinkUploadUrl(movie.poster);
        }

        if (movie.latestTrailer?.thumbnail) {
            tryUnlinkUploadUrl(movie.latestTrailer.thumbnail);
        }

        [
            movie.cast || [],
            movie.directors || [],
            movie.producers || [],
        ].forEach((array) => {
            array.forEach((person) => {
                if (person?.file) {
                    tryUnlinkUploadUrl(person.file);
                }
            });
        });

        if (movie.latestTrailer) {
            const people = [
                ...(movie.latestTrailer.directors || []),
                ...(movie.latestTrailer.producers || []),
                ...(movie.latestTrailer.singers || []),
            ];

            people.forEach((person) => {
                if (person?.file) {
                    tryUnlinkUploadUrl(person.file);
                }
            });
        }

        await Movie.findByIdAndDelete(id);

        return res.json({
            success: true,
            message: "Movie Deleted.",
        });
    } catch (err) {
        console.error("DeleteMovie Error:", err);

        return res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
}

export default {
    createMovie,
    getMovies,
    getMovieById,
    deleteMovie,
};