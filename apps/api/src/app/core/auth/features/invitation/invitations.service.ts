import { Inject, Injectable, Logger } from '@nestjs/common';
import { Repository, MoreThanOrEqual, EntityManager } from 'typeorm';
import { InvitationEntity } from './invitation.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { normalizeEmail } from '../../../../shared/user/user.utils';
import type { AuthModuleConfig } from '../../shared/config/auth-config.types';
import { AUTH_CONFIG_KEY } from '../../shared/config/auth-config.consts';
import { Mailer } from '@nestjs/mail';
import { InvitationMail } from './invitation.mail';

@Injectable()
export class InvitationsService {
  protected readonly logger = new Logger(InvitationsService.name);

  constructor(
    @InjectRepository(InvitationEntity) protected readonly repo: Repository<InvitationEntity>,
    protected readonly mailer: Mailer,
    @Inject(AUTH_CONFIG_KEY) protected readonly config: AuthModuleConfig,
  ) {}

  async create(email: string): Promise<InvitationEntity> {
    const normalizedEmail = normalizeEmail(email);
    const expiresAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000); // 15 days

    const invitation: InvitationEntity = await this.repo.manager.transaction(
      async (entityManager: EntityManager): Promise<InvitationEntity> => {
        await entityManager.delete(InvitationEntity, { email: normalizedEmail });

        const entity: InvitationEntity = entityManager.create(InvitationEntity, { email: normalizedEmail, expiresAt });

        return entityManager.save(entity);
      },
    );

    this.sendEmail(invitation);

    return invitation;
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

  sendEmail(invitation: InvitationEntity): void {
    if (!this.config.invitation) {
      return;
    }

    const url = new URL(this.config.invitation.url);

    url.searchParams.set('token', invitation.id);

    this.mailer.send(InvitationMail, { data: { url: url.toString() } }).catch((err: unknown) => this.logger.error(err));
  }
}
