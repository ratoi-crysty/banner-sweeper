import { authInvitationSchema } from '@banner-sweeper/schemas';
import { isoDateSchema } from '../../../../shared/schemas/date.schemas';
import { z } from 'zod';

export const invitationEntitySchema = authInvitationSchema.extend({
  createdAt: isoDateSchema,
  expiresAt: isoDateSchema,
});

export type InvitationEntityOutput = z.output<typeof invitationEntitySchema>;
