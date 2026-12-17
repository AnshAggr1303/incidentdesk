import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from './password.service.js';

const TOKEN_LIFETIME = '8h';
let dummyHash;

const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Authentication required');

export async function login(email, password) {
  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select('+passwordHash')
    .lean();
  // Unknown emails still pay for one hash check, so response time doesn't reveal which emails exist.
  dummyHash ??= await hashPassword('not-a-real-password');
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !passwordOk) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  const token = jwt.sign({ sub: String(user._id) }, config.JWT_SECRET, {
    expiresIn: TOKEN_LIFETIME,
  });
  return { token, user: { _id: user._id, name: user.name, email: user.email } };
}

export async function getUserFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized();
  }
  // A token for a deleted user is no longer valid.
  const user = await User.findById(payload.sub).lean();
  if (!user) throw unauthorized();
  return user;
}
