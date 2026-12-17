import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';
import { auth, wrap } from '../middleware.js';

const router = Router();
const sign = (user) => jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

router.post('/register', wrap(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  if (!['STUDENT', 'LECTURER'].includes(role)) return res.status(400).json({ message: 'Choose a valid role.' });
  const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (exists) return res.status(409).json({ message: 'An account with this email already exists.' });
  const user = await prisma.user.create({
    data: { name: name.trim(), email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 10), role },
  });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
}));

router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email: (email || '').toLowerCase().trim() } });
  if (!user || !(await bcrypt.compare(password || '', user.password)))
    return res.status(401).json({ message: 'Incorrect email or password.' });
  res.json({ token: sign(user), user: publicUser(user) });
}));

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

export default router;
