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
  return Response.json(payData, { status: payResponse.status });
}
