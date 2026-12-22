/**
 * Whether the shop takes orders yet. While false: the "opening soon" popup shows, the basket and
 * checkout say so instead of asking for details, and /api/recolte/order refuses every order.
 * Opening day: set it to true and deploy. Orders already placed can still be tracked and paid.
 */
export const SHOP_OPEN: boolean = false;
