import { env } from '@/config/env';
import { KarmaResponseSchema } from '@/validators/responses/karma.response';

export class AdjutorClient {
  private readonly baseUrl = env.ADJUTOR_BASE_URL;
  private readonly apiKey = env.ADJUTOR_API_KEY;

  async isBlacklisted(identity: string): Promise<boolean> {
    const url = `${this.baseUrl}/verification/karma/${encodeURIComponent(identity)}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.status === 404) return false;

    if (!response.ok) {
      throw new Error(`Karma API error: ${response.status}`);
    }

    const parsed = KarmaResponseSchema.safeParse(await response.json());

    // {} or unexpected shape = identity is clean
    if (!parsed.success) return false;

    return parsed.data.data !== null;
  }
}
