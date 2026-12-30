import { handle } from '../../_lib/sign.js';

export const onRequest = ({ request, env }) => handle(request, env);
