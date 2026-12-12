import { userRepository, toSafeUser } from '../repositories/user.repository.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { AppError } from '../utils/errors.js';
import type { RegisterInput, LoginInput } from '../validators/auth.validator.js';
import type { SafeUser } from '../types/auth.types.js';

export interface AuthResult {
  token: string;
  user: SafeUser;
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    // Explicitly assign USER role to prevent mass-assignment escalation
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user: toSafeUser(user) };
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const valid = await comparePassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user: toSafeUser(user) };
  },

  async getProfile(userId: string): Promise<SafeUser> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }
    return toSafeUser(user);
  },
};
