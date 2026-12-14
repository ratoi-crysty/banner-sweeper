import { z } from 'zod';

export enum UserRole {
  User = 'user',
  Admin = 'admin',
}

export const userSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  emailVerified: z.boolean(),
  roles: z.array(z.enum(UserRole)),
});

export type UserModel = z.infer<typeof userSchema>;
