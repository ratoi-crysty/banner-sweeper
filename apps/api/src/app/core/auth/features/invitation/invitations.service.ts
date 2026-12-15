import { Injectable } from '@nestjs/common';
import { Repository, MoreThanOrEqual, EntityManager } from 'typeorm';
import { InvitationEntity } from './invitation.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { normalizeEmail } from '../../../../shared/user/user.utils';

@Injectable()
export class InvitationsService {
  constructor(@InjectRepository(InvitationEntity) protected readonly repo: Repository<InvitationEntity>) {}

  async create(email: string): Promise<InvitationEntity> {
    const normalizedEmail = normalizeEmail(email);
    const expiresAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000); // 15 days

    return this.repo.manager.transaction(async (entityManager: EntityManager): Promise<InvitationEntity> => {
      await entityManager.delete(InvitationEntity, { email: normalizedEmail });

      const entity: InvitationEntity = entityManager.create(InvitationEntity, { email: normalizedEmail, expiresAt });

      return entityManager.save(entity);
    });
  }

  async getValidInvitation(email: string, id: string): Promise<InvitationEntity | undefined> {
    const entity = await this.repo.findOneBy({
      id,
      email: normalizeEmail(email),
      expiresAt: MoreThanOrEqual(new Date()),
    });

    return entity ?? undefined;
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete({ id });
  }
}
