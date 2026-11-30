import dotenv from 'dotenv';
import dns from 'node:dns';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

dotenv.config({ path: '.env.test', override: true });
dns.setServers(['8.8.8.8', '1.1.1.1']);

const db = decodeURIComponent(
  new URL(process.env.MONGO_URI).pathname.split('/').filter(Boolean).pop() || ''
);

if (db !== 'LMS_Test') {
  throw new Error('Safety check failed: database is not LMS_Test');
}

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  throw new Error('Admin credentials missing or password too short');
}

const { default: connectDB } = await import('./config/db.js');
const { default: Faculty } = await import('./models/Faculty.js');

try {
  await connectDB();

  const admin = await Faculty.findOne({ role: 'admin' });

  if (!admin) throw new Error('No existing admin found');

  const email = ADMIN_EMAIL.trim().toLowerCase();

  const duplicate = await Faculty.findOne({
    email,
    _id: { $ne: admin._id }
  });

  if (duplicate) throw new Error('Email already used by another account');

  const password = await bcrypt.hash(ADMIN_PASSWORD, 10);

  const updated = await Faculty.findOneAndUpdate(
    { _id: admin._id },
    { email, password },
    { new: true, runValidators: true }
  );

  if (!updated) throw new Error('Admin update failed');

  console.log('Email updated:', updated.email === email);
  console.log('Password verified:', await bcrypt.compare(ADMIN_PASSWORD, updated.password));
  console.log('Database:', db);
  console.log('Role:', updated.role);

} catch (error) {
  console.error('Admin update failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
  console.log('Database connection closed.');
}
