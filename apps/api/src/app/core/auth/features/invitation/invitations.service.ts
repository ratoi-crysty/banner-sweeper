import { Injectable } from '@nestjs/common';
import { QueryFailedError, Repository, MoreThanOrEqual } from 'typeorm';
import { InvitationEntity } from './invitation.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { normalizeEmail } from '../../../../shared/user/user.utils';

@Injectable()
export class InvitationsService {
  constructor(@InjectRepository(InvitationEntity) protected readonly repo: Repository<InvitationEntity>) {}

  async create(email: string): Promise<InvitationEntity> {
    const expires = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000); // 15 days

    try {
      const entity = this.repo.create({ email: normalizeEmail(email), expiresAt: expires.toISOString() });

      return await this.repo.save(entity);
    } catch (err) {
      if (!(err instanceof QueryFailedError)) {
        throw err;
      }

      console.log('Violation failed', err);

      throw err;
    }
  }

  async getValidInvitation(email: string, id: string): Promise<InvitationEntity | undefined> {
    const entity = await this.repo.findOneBy({
      id,
      email: normalizeEmail(email),
      expiresAt: MoreThanOrEqual(new Date().toISOString()),
    });

    return entity ?? undefined;
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete({ id });
  }
}
