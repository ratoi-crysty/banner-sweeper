import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm/dist/interfaces/typeorm-options.interface';
import { join } from 'node:path';

export const databaseConfigKey = Symbol.for('databaseConfig');

export const databaseConfig = registerAs(
  databaseConfigKey,
  (): TypeOrmModuleOptions => ({
    type: 'better-sqlite3',
    autoLoadEntities: true,
    synchronize: true,
    database: process.env['DB_DATABASE_PATH'] ?? join('apps', 'api', 'data', 'db.sqlite'),
  }),
);
