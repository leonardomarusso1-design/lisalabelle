import { handleRequest } from '../server/router.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '5mb',
    },
  },
};

export default function handler(req, res) {
  return handleRequest(req, res);
}
