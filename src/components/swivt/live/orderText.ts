import type { Order, OrderStatus } from "@/lib/types";

/* What an order's status is called. The same words as the phone app's (`lib/data/orders.dart`). */

type Placed = Pick<Order, "status" | "channel"> & { restaurant: { name: string } };

export const failed = (status: OrderStatus) =>
  ["delivery_failed", "rejected", "cancelled"].includes(status);

/** A collected pickup order is over; a delivery that was picked up is on its way. */
export const over = ({ status, channel }: Pick<Order, "status" | "channel">) =>
  failed(status) || status === "delivered" || (status === "picked_up" && channel === "pickup");

/** In a list, and as a step. */
export const statusText = (status: OrderStatus, pickup: boolean) =>
  ({
    awaiting_payment: "Waiting for payment",
    pending: "Awaiting kitchen",
    accepted: "Accepted",
    preparing: "Cooking",
    ready: pickup ? "Ready" : "Packed",
    picked_up: pickup ? "Collected" : "On the way",
    delivered: "Delivered",
    delivery_failed: "Not delivered",
    rejected: "Not accepted",
    cancelled: "Cancelled",
  })[status];

/** What an order says when it gets to [status]. */
export const headline = ({ channel, restaurant }: Placed, status: OrderStatus) => {
  const pickup = channel === "pickup";
  return {
    awaiting_payment: "Waiting for your payment",
    pending: `Waiting for ${restaurant.name} to accept`,
    accepted: `Accepted by ${restaurant.name}`,
    preparing: "The kitchen is cooking",
    ready: pickup ? "Ready to collect" : "Packed and ready to leave",
    picked_up: pickup ? "Collected" : "On its way to you",
    delivered: "Delivered",
    delivery_failed: "Couldn’t be delivered",
    rejected: `${restaurant.name} couldn’t take it`,
    cancelled: "Cancelled",
  }[status];
};
