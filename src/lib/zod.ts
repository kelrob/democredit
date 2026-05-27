import { z, ZodError, ZodType } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

export { z, ZodError, ZodType };
