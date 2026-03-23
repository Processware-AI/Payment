export async function onRequestPost(context) {
  const { paymentKey, orderId, amount } = await context.request.json();
  const secretKey = context.env.TOSS_SECRET_KEY;

  const response = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(secretKey + ":")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ paymentKey, orderId, amount }),
  });

  const data = await response.json();
  return Response.json(data, { status: response.status });
}
