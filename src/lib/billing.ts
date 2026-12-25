import Stripe from "stripe";
import { q } from "./db";

export const billingReady = () => !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID && process.env.STRIPE_WEBHOOK_SECRET);
let shared: Stripe | undefined;
export const stripe = () => (shared ??= new Stripe(process.env.STRIPE_SECRET_KEY!));

/** Stripe can deliver events late or out of order, so ask it for the current state instead of trusting the event. */
export async function syncCustomer(customer: string) {
  const subs = await stripe().subscriptions.list({ customer, status: "all", limit: 20 });
  const paid = subs.data.some((s) => ["active", "trialing", "past_due"].includes(s.status));
  await q("update users set plan=$2 where stripe_customer_id=$1", [customer, paid ? "pro" : "free"]);
}
