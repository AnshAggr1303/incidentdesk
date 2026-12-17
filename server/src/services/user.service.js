import { User } from '../models/User.js';

export async function createUser({ name, email }) {
  // A duplicate email throws E11000, which errorHandler turns into 409.
  const user = await User.create({ name, email });
  return user.toObject();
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
