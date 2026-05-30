import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('transactions', (table) => {
    table.string('id', 26).primary();
    table.string('reference', 26).notNullable().unique();
    table.string('wallet_id', 26).notNullable();
    table.enu('type', ['credit', 'debit']).notNullable();
    table.decimal('amount', 15, 2).notNullable();
    table.decimal('balance_before', 15, 2).notNullable();
    table.decimal('balance_after', 15, 2).notNullable();
    table.string('description', 255).notNullable().defaultTo('');
    table.enu('status', ['pending', 'completed', 'failed']).notNullable().defaultTo('completed');
    table.json('metadata').nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    table.foreign('wallet_id').references('id').inTable('wallets').onDelete('RESTRICT');
    table.index(['wallet_id', 'created_at'], 'idx_transactions_wallet_created');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('transactions');
}
