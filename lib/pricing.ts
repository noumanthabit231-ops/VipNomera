export const VIP_PRICE = 5000;
export const LISTING_FEE_RATE = 0.01;

export function listingFee(price: number) {
  return Math.ceil(price * LISTING_FEE_RATE);
}

export function formatPrice(price: number) {
  return `${new Intl.NumberFormat("ru-KZ").format(price)} ₸`;
}
