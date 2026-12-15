// adminValidators.js - zod rules for admin user routes.
import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(['ACTIVE', 'SUSPENDED'], { error: 'accountStatus must be ACTIVE or SUSPENDED' }),
});
