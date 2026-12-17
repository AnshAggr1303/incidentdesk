import { getOnCallMember, getNextMember } from '../src/services/oncall.service.js';

const startsAt = new Date('2026-01-01T00:00:00Z');
const rotation = { members: ['a', 'b', 'c'], shiftHours: 8, startsAt };
const at = (hours) => new Date(startsAt.getTime() + hours * 3600000);

describe('getOnCallMember', () => {
  it('returns the first member at startsAt', () => {
    expect(getOnCallMember(rotation, startsAt)).toBe('a');
  });

  it('stays on the same member just before a shift boundary', () => {
    expect(getOnCallMember(rotation, new Date(at(8).getTime() - 1))).toBe('a');
  });

  it('moves to the next member exactly at the boundary', () => {
    expect(getOnCallMember(rotation, at(8))).toBe('b');
    expect(getOnCallMember(rotation, at(16))).toBe('c');
  });

  it('wraps around after the last member', () => {
    expect(getOnCallMember(rotation, at(24))).toBe('a');
    expect(getOnCallMember(rotation, at(33))).toBe('b');
  });

  it('returns null for an empty rotation', () => {
    expect(getOnCallMember({ ...rotation, members: [] }, at(1))).toBeNull();
  });

  it('returns null before startsAt', () => {
    expect(getOnCallMember(rotation, new Date(startsAt.getTime() - 1))).toBeNull();
  });
});

describe('getNextMember', () => {
  it('returns the following member', () => {
    expect(getNextMember(rotation, 'a')).toBe('b');
  });

  it('wraps from the last member to the first', () => {
    expect(getNextMember(rotation, 'c')).toBe('a');
  });

  it('returns the same member for a one-person rotation', () => {
    expect(getNextMember({ ...rotation, members: ['a'] }, 'a')).toBe('a');
  });

  it('returns null for an empty rotation', () => {
    expect(getNextMember({ ...rotation, members: [] }, 'a')).toBeNull();
  });
});
