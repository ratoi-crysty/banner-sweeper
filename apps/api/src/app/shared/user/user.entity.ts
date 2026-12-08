import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { UserModel, UserRole, userSchema } from '@banner-sweeper/schemas';

@Entity()
export class UserEntity implements UserModel {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  email!: string;

  @Column('text')
  passwordHash!: string;

  @Column('boolean')
  emailVerified!: boolean;

  @Column({ type: 'simple-array', enum: UserRole })
  roles!: UserRole[];

  toJSON(): UserModel {
    return userSchema.parse(this);
  }
}
