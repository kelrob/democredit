import knex from 'knex';
import { env } from './env';

const db = knex({
  client: 'mysql2',
  connection: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    timezone: '+00:00',
    typeCast(field: { type: string; string: () => string | null }, next: () => unknown) {
      if (field.type === 'NEWDECIMAL' || field.type === 'DECIMAL') {
        const value = field.string();
        return value === null ? null : parseFloat(value);
      }
      return next();
    },
  },
  pool: { min: 2, max: 10 },
  acquireConnectionTimeout: 10_000,
});

export default db;
