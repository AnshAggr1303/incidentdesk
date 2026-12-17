import { User } from '../models/User.js';
import { hashPassword } from './password.service.js';

export async function createUser({ name, email, password }) {
  // A duplicate email throws E11000, which errorHandler turns into 409.
  const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  return user.toObject(); // the schema's transform drops passwordHash
}

export async function listUsers({ page, limit }) {
  const [data, total] = await Promise.all([
    User.find()
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(),
  ]);
  return { data, page, limit, total };
}
