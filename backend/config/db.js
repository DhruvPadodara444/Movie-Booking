// import mongoose from "mongoose";

// export const connectDB = async () => {
//     await mongoose.connect('mongodb+srv://dhruvpadodara4_db_user:moviebook111@cluster0.c73ycoo.mongodb.net/MovieBook')
//         .then(() => console.log('DB CONNECTED'))
// }




import mongoose from "mongoose";

let cachedConnection = null;
let cachedPromise = null;

export const connectDB = async () => {
    if (cachedConnection && mongoose.connection.readyState === 1) {
        return cachedConnection;
    }

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is not configured");
    }

    if (!cachedPromise) {
        cachedPromise = mongoose.connect(process.env.MONGO_URI)
            .then((connection) => connection)
            .catch((error) => {
                cachedPromise = null;
                throw error;
            });
    }

    try {
        cachedConnection = await cachedPromise;
        return cachedConnection;
    } catch (error) {
        cachedPromise = null;
        throw error;
    }
};