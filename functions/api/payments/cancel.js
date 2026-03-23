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
  return Response.json(data, { status: response.status });
}
