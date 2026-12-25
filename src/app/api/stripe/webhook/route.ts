import { billingReady, stripe, syncCustomer } from "@/lib/billing";
export async function POST(req: Request) {
  if (!billingReady()) return new Response("Payments not set up", { status: 503 });
  let event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch { return new Response("Bad signature", { status: 400 }); }
  if (event.type === "checkout.session.completed" || event.type.startsWith("customer.subscription.")) {
    const c = (event.data.object as { customer?: string | { id: string } | null }).customer;
    if (c) await syncCustomer(typeof c === "string" ? c : c.id);
  }
  return new Response("ok");
}
