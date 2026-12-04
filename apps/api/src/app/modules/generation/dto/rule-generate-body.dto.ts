import { createZodDto } from 'nestjs-zod';
import { generationRequestSchema } from '@banner-sweeper/schemas';

export class RuleGenerateBodyDto extends createZodDto(generationRequestSchema) {}
