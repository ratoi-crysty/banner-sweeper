import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('mfa_failures')
@Index('mfa_failures_user_id_failed_at_idx', ['userId', 'failedAt'])
@Index('mfa_failures_failed_at_idx', ['failedAt'])
export class MfaFailureEntity {
  @PrimaryGeneratedColumn('identity', { type: 'integer', generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ type: 'text', name: 'user_id' })
  userId!: string;

  @Column({ type: 'datetime', name: 'failed_at' })
  failedAt!: Date;
}
