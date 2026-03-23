export async function onRequestPost(context) {
  const { authKey, customerKey, orderId, orderName, amount } = await context.request.json();
  const secretKey = context.env.TOSS_SECRET_KEY;
  const authHeader = `Basic ${btoa(secretKey + ":")}`;

  // 빌링키 발급
  const response = await fetch("https://api.tosspayments.com/v1/billing/authorizations/issue", {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ authKey, customerKey }),
  });

  const data = await response.json();
  if (!response.ok) {
    return Response.json(data, { status: response.status });
  }

  // 빌링키로 첫 결제 실행
  const billingKey = data.billingKey;

  const payResponse = await fetch(`https://api.tosspayments.com/v1/billing/${billingKey}`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ customerKey, orderId, orderName, amount }),
  });

  const payData = await payResponse.json();

  // KV에 결제 내역 저장
  const history = JSON.parse(await context.env.PAYMENT_STORE.get("history") || "[]");
  history.push({
    type: "billing",
    status: payResponse.ok ? "success" : "fail",
    paymentKey: payData.paymentKey || null,
    orderId: payData.orderId || orderId,
    orderName: payData.orderName || orderName,
    amount: payData.totalAmount || amount,
    method: payData.method || null,
    code: payData.code || null,
    message: payData.message || null,
    approvedAt: payData.approvedAt || null,
    timestamp: new Date().toISOString(),
  });
  await context.env.PAYMENT_STORE.put("history", JSON.stringify(history));

  return Response.json(payData, { status: payResponse.status });
}
