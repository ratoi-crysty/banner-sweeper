import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { Nullable } from '../../../../shared/types/optional-nullable';
import type { MfaState, SessionRecord } from '@nestjs/authentication';

import { Json } from '../../shared/auth-data.types';

@Entity('sessions')
@Index('sessions_user_id_idx', ['userId'])
@Index('sessions_expires_at_idx', ['expiresAt'])
export class SessionEntity implements Nullable<Omit<SessionRecord, 'extra'>> {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @Column({ type: 'text', name: 'user_id' })
  userId!: string;

  @Column({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;

  @Column({ type: 'datetime', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'datetime', name: 'last_active_at' })
  lastActiveAt!: Date;

  @Column({ type: 'text', nullable: true })
  mfa!: MfaState | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, Json> | null;
}
