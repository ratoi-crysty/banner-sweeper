import { Mailable, MailContent, Mailer, MailTemplateContent } from '@nestjs/mail';
import {
  AuthenticationRegistry,
  PasswordResetAccount,
  PasswordResetHandler,
  PasswordResetLink,
} from '@nestjs/authentication';
import { UserService } from '../../../../../shared/user/user.service';
import { UserCredentials } from '../../../../../shared/user/user.types';
import { Injectable } from '@nestjs/common';

@Injectable()
class PasswordResetMail implements Mailable<PasswordResetLink> {
  render({ url }: PasswordResetLink): MailContent | MailTemplateContent | Promise<MailContent | MailTemplateContent> {
    return {
      subject: 'Reset your password',
      template: 'password-reset',
      context: { url },
    };
  }
}

@Injectable()
export class PasswordResetMailer extends PasswordResetHandler {
  constructor(
    protected readonly userService: UserService,
    protected readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();

    registry.registerHandler('passwordReset', this);
  }

  override async findUser(email: string): Promise<PasswordResetAccount | null> {
    const user: UserCredentials | undefined = await this.userService.findCredentials(email);

    return user ?? null;
  }

  override async send(link: PasswordResetLink): Promise<void> {
    await this.mailer.send(PasswordResetMail, { to: link.email, data: link });
  }

  override async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.userService.updatePassword(userId, passwordHash);
  }
}
