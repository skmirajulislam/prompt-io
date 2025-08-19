import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase from '@/lib/mongodb';
import User from '@/models/User';
import { validateEmail, validatePassword, sanitizeInput } from '@/lib/validations';

/**
 * API route for user registration
 */
export async function POST(req: Request) {
    try {
        await connectToDatabase();
        const { name, email, password, role } = await req.json();

        // Sanitize inputs
        const sanitizedName = sanitizeInput(name);
        const sanitizedEmail = sanitizeInput(email);

        // Validate inputs
        if (!sanitizedName || !sanitizedEmail || !password) {
            return NextResponse.json({ message: 'All fields are required' }, { status: 400 });
        }
        if (!validateEmail(sanitizedEmail)) {
            return NextResponse.json({ message: 'Invalid email format' }, { status: 400 });
        }
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            return NextResponse.json({ message: passwordValidation.message }, { status: 400 });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: sanitizedEmail });
        if (existingUser) {
            return NextResponse.json({ message: 'User with this email already exists' }, { status: 409 });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const newUser = await User.create({
            name: sanitizedName,
            email: sanitizedEmail,
            password: hashedPassword,
            role: role || 'Normal User', // Default to 'Normal User' if not specified
            authProvider: 'manual'
        });

        // Do not return password
        const userResponse = newUser.toObject();
        delete userResponse.password;

        return NextResponse.json({ message: 'User registered successfully', user: userResponse }, { status: 201 });
    } catch (error) {
        console.error('Registration error:', error);
        return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
    }
}