import { Rotation } from '../models/Rotation.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { getOnCallMember } from './oncall.service.js';

export async function getRotation(now = new Date()) {
  const rotation = await Rotation.findOne().populate('members').lean();
  if (!rotation) throw new AppError(404, 'NOT_FOUND', 'No rotation has been set up');
  const onCallId = getOnCallMember(rotation, now)?._id;
  const onCallNow = rotation.members.find((m) => String(m._id) === String(onCallId)) ?? null;
  return { ...rotation, onCallNow };
}

export async function putRotation(input) {
  const distinctIds = [...new Set(input.members)];
  const found = await User.countDocuments({ _id: { $in: distinctIds } });
  if (found !== distinctIds.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Some members are not existing users', [
      { in: 'body', field: 'members', message: 'Unknown user id' },
    ]);
  }
  await Rotation.findOneAndUpdate({}, input, { upsert: true, runValidators: true });
  return getRotation();
}
