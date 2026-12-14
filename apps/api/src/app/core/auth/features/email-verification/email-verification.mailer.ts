import { Mailable, MailContent, Mailer, MailTemplateContent } from '@nestjs/mail';
import { AuthenticationRegistry, EmailVerificationHandler, EmailVerificationLink } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { UserService } from '../../../../shared/user/user.service';
import { normalizeEmail } from '../../../../shared/user/user.utils';
import { UserEntity } from '../../../../shared/user/user.entity';

@Injectable()
class EmailVerificationMail implements Mailable<EmailVerificationLink> {
  render({
    url,
  }: EmailVerificationLink): MailContent | MailTemplateContent | Promise<MailContent | MailTemplateContent> {
    return {
      subject: 'Confirm your email-token address',
      template: 'verify-email-token',
      context: { url },
    };
  }
}

@Injectable()
export class EmailVerificationMailer extends EmailVerificationHandler {
  constructor(
    protected readonly userService: UserService,
    protected readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();

    registry.registerHandler('emailVerification', this);
  }

  override async send(link: EmailVerificationLink): Promise<void> {
    await this.mailer.send(EmailVerificationMail, { to: link.email, data: link });
  }

  override async markVerified(userId: string, email: string): Promise<boolean> {
    const user: UserEntity = await this.userService.getItem(userId);

    if (user.email !== normalizeEmail(email)) {
      return false;
    }

    await this.userService.patch(userId, { emailVerified: true });

    return true;
  }
}
