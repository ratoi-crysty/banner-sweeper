import {
  AuthenticationStorage,
  RefreshTokenRecord,
  RefreshTokenStore as RefreshTokenStoreInterface,
} from '@nestjs/authentication';
import { withoutNulls } from '../../../../shared/utils/object.utils';
import { DataSource, IsNull, LessThanOrEqual } from 'typeorm';
import { RefreshTokenEntity } from './refresh.entity';
import { Json } from '../../shared/auth-data.types';

export class RefreshTokenStore implements RefreshTokenStoreInterface {
  constructor(
    protected readonly dataSource: DataSource,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({
      refreshTokens: this,
    });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.manager.findOneBy(RefreshTokenEntity, { id });
    if (!row) {
      return undefined;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { revoked: _, ...token } = row;
    return withoutNulls(token);
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    const claims = (record.claims ?? null) as Record<string, Json> | null;
    await this.manager.insert(RefreshTokenEntity, { ...record, usedAt: record.usedAt ?? null, claims });
    await this.manager.delete(RefreshTokenEntity, { familyExpiresAt: LessThanOrEqual(record.createdAt) });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // Conditional: of two refreshes with the same token, one updates the row.
    const { affected } = await this.manager.update(RefreshTokenEntity, { id, usedAt: IsNull() }, { usedAt: at });
    return affected === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revokeRefreshTokens('familyId', familyId);
  }

  isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    return this.manager.existsBy(RefreshTokenEntity, { familyId, revoked: true });
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.revokeRefreshTokens('userId', userId);
  }

  /**
   * Locks the rows in id order before updating them. Parallel refreshes of a reused token each
   * revoke the family, and two multi-row UPDATEs that lock the same rows in different orders
   * deadlock: the loser would answer with a 500 instead of a 401.
   */
  protected async revokeRefreshTokens(column: 'familyId' | 'userId', value: string): Promise<void> {
    await this.manager.update(RefreshTokenEntity, { [column]: value }, { revoked: true });
  }

  protected get manager() {
    return this.dataSource.manager;
  }
}
