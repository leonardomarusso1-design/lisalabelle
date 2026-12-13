import { prepareApiRequest } from '../server/request-url.js';
import { handleRequest } from '../server/router.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '5mb',
    },
  },
};

// Projeto Vite: a Vercel não publica catch-all ([...path]) com mais de um segmento.
// O rewrite de vercel.json manda todo /api/* para esta função.
export default function handler(req, res) {
  prepareApiRequest(req);
  return handleRequest(req, res);
}
