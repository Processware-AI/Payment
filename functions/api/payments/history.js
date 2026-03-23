export async function onRequestGet(context) {
  const history = JSON.parse(await context.env.PAYMENT_STORE.get("history") || "[]");
  return Response.json(history.slice().reverse());
}
