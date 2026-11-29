import { createZodDto } from 'nestjs-zod';
import { idParamsSchema } from '@banner-sweeper/schemas';

export class IdParamsDto extends createZodDto(idParamsSchema) {}
