import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

dns.setServers(['8.8.8.8', '1.1.1.1']);

import connectDB from '../config/db.js';
import Faculty from '../models/Faculty.js';

const createAdmin = async () => {
    try {
        // Check environment variables
        const {
            ADMIN_NAME,
            ADMIN_EMAIL,
            ADMIN_PASSWORD,
            ADMIN_EMPLOYEE_ID
        } = process.env;

        if (
            !ADMIN_NAME ||
            !ADMIN_EMAIL ||
            !ADMIN_PASSWORD ||
            !ADMIN_EMPLOYEE_ID
        ) {
            throw new Error('Admin environment variables are missing');
        }

        if (ADMIN_PASSWORD.length < 8) {
            throw new Error('Admin password must contain at least 8 characters');
        }

        // Connect database
        await connectDB();

        // Check existing admin
        const existingAdmin = await Faculty.findOne({
            role: 'admin'
        });

        if (existingAdmin) {
            console.log('Admin account already exists.');
            return;
        }

        // Check duplicate email
        const existingEmail = await Faculty.findOne({
            email: ADMIN_EMAIL.toLowerCase()
        });

        if (existingEmail) {
            throw new Error('This email is already registered');
        }

        // Check duplicate employee ID
        const existingEmployee = await Faculty.findOne({
            employeeId: ADMIN_EMPLOYEE_ID
        });

        if (existingEmployee) {
            throw new Error('This employee ID is already registered');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(
            ADMIN_PASSWORD,
            10
        );

        // Create admin
        const admin = await Faculty.create({
            name: ADMIN_NAME,
            email: ADMIN_EMAIL.toLowerCase().trim(),
            employeeId: ADMIN_EMPLOYEE_ID,
            department: 'Administration',
            specialization: 'System Administration',
            experience: 0,
            password: hashedPassword,
            role: 'admin'
        });

        console.log('Admin created successfully!');
        console.log('Admin Email:', admin.email);
        console.log('Admin Employee ID:', admin.employeeId);

    } catch (error) {
        console.error('Admin creation failed:', error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
        console.log('Database connection closed.');
    }
};

createAdmin();