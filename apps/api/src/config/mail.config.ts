import { registerAs } from '@nestjs/config';
import { FileTemplateEngine, LogMailTransport, MailModuleOptions, SmtpTransport } from '@nestjs/mail';
import { join } from 'node:path';

const mailConfigKey = Symbol('mailConfig');

export const mailConfigFactory = (): MailModuleOptions => ({
  transport: process.env.SMTP_URL ? new SmtpTransport({ url: process.env.SMTP_URL }) : new LogMailTransport(),
  templates: new FileTemplateEngine({ dir: join(__dirname, 'app/core/mail/templates') }),
  from: 'Accounts <do-not-reply@personal-homelab.com>',
});

export const mailConfig = registerAs(mailConfigKey, mailConfigFactory);
