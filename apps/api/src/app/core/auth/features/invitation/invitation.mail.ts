import { Mailable, MailTemplateContent } from '@nestjs/mail';

export interface InvitationLink {
  url: string;
}

export class InvitationMail implements Mailable<InvitationLink> {
  render(data: InvitationLink): MailTemplateContent {
    return {
      subject: 'Invitation Mail',
      template: 'invitation',
      context: { url: data.url },
    };
  }
}
