import type { Knex } from "knex";
import { ulid } from "ulid";
import type { User } from "@/validators/schemas/user.schema";
import type { RegisterDto } from "@/validators/requests/auth.validator";

export class UserRepository {
  constructor(private readonly db: Knex) {}

  private conn(trx?: Knex.Transaction) {
    return (trx ?? this.db)<User>("users");
  }

  async findById(
    id: string,
    trx?: Knex.Transaction,
  ): Promise<User | undefined> {
    return this.conn(trx).where({ id }).first();
  }

  async findByEmail(
    email: string,
    trx?: Knex.Transaction,
  ): Promise<User | undefined> {
    return this.conn(trx).where({ email }).first();
  }

  async findByPhone(
    phone: string,
    trx?: Knex.Transaction,
  ): Promise<User | undefined> {
    return this.conn(trx).where({ phone }).first();
  }

  async create(
    dto: RegisterDto,
    passwordHash: string,
    trx?: Knex.Transaction,
  ): Promise<User> {
    const now = new Date();
    const user: User = {
      id: ulid(),
      first_name: dto.first_name,
      last_name: dto.last_name,
      email: dto.email,
      phone: dto.phone,
      password_hash: passwordHash,
      created_at: now,
      updated_at: now,
    };
    await this.conn(trx).insert(user);
    return user;
  }
}
