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

  // KV에 결제 내역 저장
  const history = JSON.parse(await context.env.PAYMENT_STORE.get("history") || "[]");
  history.push({
    type: "payment",
    status: response.ok ? "success" : "fail",
    paymentKey: data.paymentKey || paymentKey,
    orderId: data.orderId || orderId,
    orderName: data.orderName || null,
    amount: data.totalAmount || amount,
    method: data.method || null,
    code: data.code || null,
    message: data.message || null,
    approvedAt: data.approvedAt || null,
    timestamp: new Date().toISOString(),
  });
  await context.env.PAYMENT_STORE.put("history", JSON.stringify(history));

  return Response.json(data, { status: response.status });
}
