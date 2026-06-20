import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import db from '../db.js';
import { findUserByEmail, findUserById, createUser, ensureUserHasFriendId } from '../models/userModel.js';
import { generateToken } from '../utils/jwt.js';

const googleClient = new OAuth2Client(process.env.VITE_GOOGLE_CLIENT_ID);
const registerSchema = z.object({
  full_name: z.string().min(3, 'Full name must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    // Validate request body
    const validatedData = registerSchema.parse(req.body);

    // Check if user exists
    const userExists = await findUserByEmail(validatedData.email);
    if (userExists) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(validatedData.password, salt);

    // Create user
    const userId = await createUser({
      full_name: validatedData.full_name,
      email: validatedData.email,
      password: hashedPassword,
    });

    if (userId) {
      const user = await findUserById(userId);
      res.status(201).json({
        user,
        token: generateToken(userId),
      });
    } else {
      res.status(400).json({ error: 'Invalid user data' });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    // Check for user email
    const user = await findUserByEmail(validatedData.email);

    if (user && (await bcrypt.compare(validatedData.password, user.password))) {
      await ensureUserHasFriendId(user.id);
      const safeUser = await findUserById(user.id);
      res.json({
        user: safeUser,
        token: generateToken(user.id),
      });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    await ensureUserHasFriendId(req.user.id);
    const user = await findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json(user);
  } catch (error) {
    console.error('getMe error:', error);
    res.status(500).json({ error: 'Failed to load profile' });
  }
};

// @desc    Authenticate a user via Google Sign-In
// @route   POST /api/auth/google
// @access  Public
export const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.VITE_GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    if (!payload) return res.status(400).json({ error: 'Invalid Google token' });
    
    const { email, name, picture } = payload;

    // Check if user exists
    let user = await findUserByEmail(email);

    if (!user) {
      const userId = await createUser({
        full_name: name,
        email: email,
        password: null,
        profile_picture: picture,
        profile_image: picture,
      });
      user = await findUserById(userId);
    } else {
      await ensureUserHasFriendId(user.id);
      if (picture && !user.profile_image && !user.profile_picture) {
        await db.query(
          'UPDATE users SET profile_picture = ?, profile_image = ? WHERE id = ?',
          [picture, picture, user.id]
        );
      }
      user = await findUserById(user.id);
    }

    res.json({
      user,
      token: generateToken(user.id),
    });
  } catch (error) {
    console.error('Google Auth Error:', error);
    res.status(500).json({ error: 'Server error during Google auth' });
  }
};
