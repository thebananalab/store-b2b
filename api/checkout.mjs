import { handleCheckout } from './_checkout.mjs';

export function POST(request) {
  return handleCheckout(request, process.env);
}
