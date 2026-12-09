import { z } from 'zod';
import { idParam } from '../../utils/schemas.js';

export const toggleWishlist = z.object({ params: idParam('productId') });
