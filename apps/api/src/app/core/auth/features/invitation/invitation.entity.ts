import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { AuthInvitationModel } from '@banner-sweeper/schemas';

@Entity()
export class InvitationEntity implements AuthInvitationModel {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text', { unique: true })
  email!: string;

  @CreateDateColumn()
  createdAt!: string;

  @Column('datetime')
  expiresAt!: string;
}
