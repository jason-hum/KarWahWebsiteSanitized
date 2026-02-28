export const CartStatus = {
  ACTIVE: "ACTIVE",
  ABANDONED: "ABANDONED",
  CONVERTED: "CONVERTED",
} as const;

export type CartStatus = (typeof CartStatus)[keyof typeof CartStatus];

export const OrderStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  FULFILLED: "FULFILLED",
  CANCELED: "CANCELED",
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];
