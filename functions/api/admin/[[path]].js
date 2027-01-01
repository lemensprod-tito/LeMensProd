// Toutes les routes /api/admin/* passent par la même fonction ; les droits sont vérifiés dans _lib/admin.js.
import { handle } from '../../_lib/admin.js';

export const onRequest = ({ request, env }) => handle(request, env);
