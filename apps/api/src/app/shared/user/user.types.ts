import { UserEntity } from './user.entity';

export type UserCredentials = Required<Pick<UserEntity, 'id' | 'email' | 'passwordHash'>>;
