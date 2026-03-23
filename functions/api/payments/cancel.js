export async function onRequestPost(context) {
  const { paymentKey, cancelReason } = await context.request.json();
  const secretKey = context.env.TOSS_SECRET_KEY;

  const response = await fetch(`https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}/cancel`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(secretKey + ":")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ cancelReason: cancelReason || "고객 요청에 의한 취소" }),
  });

  const data = await response.json();

  // KV에서 해당 결제 내역을 취소 상태로 업데이트
  if (response.ok) {
    const history = JSON.parse(await context.env.PAYMENT_STORE.get("history") || "[]");
    const record = history.find(h => h.paymentKey === paymentKey && h.status === "success");
    if (record) {
      record.status = "cancelled";
      record.cancelledAt = new Date().toISOString();
      record.cancelReason = cancelReason || "고객 요청에 의한 취소";
    }
    await context.env.PAYMENT_STORE.put("history", JSON.stringify(history));
  }

  return Response.json(data, { status: response.status });
}
