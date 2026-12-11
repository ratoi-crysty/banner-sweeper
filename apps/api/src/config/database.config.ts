import { registerAs } from '@nestjs/config';
import { join } from 'node:path';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfigKey = Symbol.for('databaseConfig');

export const databaseConfigFactory = (): TypeOrmModuleOptions => ({
  type: 'better-sqlite3',
  autoLoadEntities: true,
  synchronize: true,
  database: process.env['DB_DATABASE_PATH'] ?? join('apps', 'api', 'data', 'db.sqlite'),
});

export const databaseConfig = registerAs(databaseConfigKey, databaseConfigFactory);
