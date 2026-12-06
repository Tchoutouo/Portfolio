// POST /api/contact : formulaire de contact (voir src/lib/contact/handler.ts).
import { createContactHandler } from '@/lib/contact/handler';

export const POST = createContactHandler();
