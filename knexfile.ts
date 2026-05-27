import type { Knex } from 'knex';
import dotenv from 'dotenv';

dotenv.config();

const base: Knex.Config = {
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: '+00:00',
  },
  migrations: {
    directory: './migrations',
    extension: 'ts',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './seeds',
    extension: 'ts',
  },
};

const config: Record<string, Knex.Config> = {
  development: base,
  test: {
    ...base,
    connection: {
      ...base.connection as object,
      database: process.env.DB_NAME_TEST ?? 'democredit_test',
    },
  },
  production: {
    ...base,
    pool: { min: 2, max: 10 },
  },
};

export default config;
