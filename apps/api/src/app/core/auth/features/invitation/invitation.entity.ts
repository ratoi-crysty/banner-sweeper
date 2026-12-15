import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { InvitationEntityOutput } from './invitation.schemas';

@Entity()
export class InvitationEntity implements InvitationEntityOutput {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text', { unique: true })
  email!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @Column('datetime')
  expiresAt!: Date;
}
