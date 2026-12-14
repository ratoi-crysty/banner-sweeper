import type { TotpRecord } from '@nestjs/authentication';
import { Column, Entity, PrimaryColumn } from 'typeorm';
import { Nullable } from '../../../../shared/types/optional-nullable';

@Entity('mfa_authenticators')
export class MfaAuthenticatorEntity implements Nullable<TotpRecord> {
  @PrimaryColumn({ type: 'text', name: 'user_id' })
  userId!: string;

  @Column({ type: 'text' })
  secret!: string;

  @Column({ type: 'boolean' })
  confirmed!: boolean;

  @Column({ type: 'text', name: 'pending_secret', nullable: true })
  pendingSecret!: string | null;

  @Column({ type: 'integer', name: 'last_used_step', nullable: true })
  lastUsedStep!: number | null;
}
