import mongoose from 'mongoose';

let connectionPromise = null;

const connectDB = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('MONGO_URI is missing from environment variables');
        }

        // Reuse an already established connection
        if (mongoose.connection.readyState === 1) {
            return mongoose;
        }

        // Reuse an ongoing connection attempt
        if (!connectionPromise) {
            connectionPromise = mongoose.connect(process.env.MONGO_URI, {
                serverSelectionTimeoutMS: 10000
            })
                .then(() => {
                    console.log('MongoDB connected successfully');
                    return mongoose;
                })
                .catch((error) => {
                    connectionPromise = null;
                    throw error;
                });
        }

        return await connectionPromise;

    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        throw error;
    }
};

export default connectDB;