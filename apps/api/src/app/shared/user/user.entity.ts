import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { UserModel, UserRole, userSchema } from '@banner-sweeper/schemas';

@Entity()
export class UserEntity implements UserModel {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text', unique: true })
  email!: string;

  @Column('text')
  name!: string;

  @Column('text', { select: false })
  passwordHash?: string;

  @Column('boolean')
  emailVerified!: boolean;

  @Column({ type: 'simple-array' })
  roles!: UserRole[];

  protected toJSON(): UserModel {
    return userSchema.parse(this);
  }
}
