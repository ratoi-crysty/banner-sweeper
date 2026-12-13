import type { TotpRecord } from '@nestjs/authentication';
import { Column, Entity, PrimaryColumn } from 'typeorm';
import { Nullable } from '../../../../shared/types/optional-nullable';

// The authentication tables, read and written by TypeOrmAuthenticationStore: the same
// tables as the Drizzle schema in src/database/schema.ts. Every column states its type, so
// the entities load the same with or without emitted decorator metadata (the TypeORM CLI
// runs them through tsx, which emits none). Tokens, links and sessions are stored by their
// SHA-256; TOTP secrets arrive encrypted.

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
