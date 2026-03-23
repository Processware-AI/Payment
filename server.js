require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const TOSS_SECRET_KEY = process.env.TOSS_SECRET_KEY;
const TOSS_CLIENT_KEY = process.env.TOSS_CLIENT_KEY;

// 결제 내역 저장 (인메모리)
const paymentHistory = [];

// 클라이언트 키 전달 API
app.get("/api/config", (req, res) => {
  res.json({ clientKey: TOSS_CLIENT_KEY });
});

// 단건 결제 승인 API
app.post("/api/payments/confirm", async (req, res) => {
  const { paymentKey, orderId, amount } = req.body;

  const response = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(TOSS_SECRET_KEY + ":").toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ paymentKey, orderId, amount }),
  });

  const data = await response.json();

  paymentHistory.push({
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

  res.status(response.status).json(data);
});

// 구독(빌링) - 빌링키 발급 승인 API
app.post("/api/billing/confirm", async (req, res) => {
  const { authKey, customerKey } = req.body;

  const response = await fetch("https://api.tosspayments.com/v1/billing/authorizations/issue", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(TOSS_SECRET_KEY + ":").toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ authKey, customerKey }),
  });

  const data = await response.json();
  if (!response.ok) {
    return res.status(response.status).json(data);
  }

  // 빌링키로 첫 결제 실행
  const billingKey = data.billingKey;
  const { orderId, orderName, amount } = req.body;

  const payResponse = await fetch(`https://api.tosspayments.com/v1/billing/${billingKey}`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(TOSS_SECRET_KEY + ":").toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ customerKey, orderId, orderName, amount }),
  });

  const payData = await payResponse.json();

  paymentHistory.push({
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

  res.status(payResponse.status).json(payData);
});

// 결제 취소 API
app.post("/api/payments/cancel", async (req, res) => {
  const { paymentKey, cancelReason } = req.body;

  const response = await fetch(`https://api.tosspayments.com/v1/payments/${paymentKey}/cancel`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(TOSS_SECRET_KEY + ":").toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ cancelReason: cancelReason || "고객 요청에 의한 취소" }),
  });

  const data = await response.json();

  if (response.ok) {
    const record = paymentHistory.find(h => h.paymentKey === paymentKey && h.status === "success");
    if (record) {
      record.status = "cancelled";
      record.cancelledAt = new Date().toISOString();
      record.cancelReason = cancelReason || "고객 요청에 의한 취소";
    }
  }

  res.status(response.status).json(data);
});

// 결제 내역 조회 API
app.get("/api/payments/history", (req, res) => {
  res.json(paymentHistory.slice().reverse());
});

app.listen(process.env.PORT || 3000, () => {
  console.log(`서버 실행: http://localhost:${process.env.PORT || 3000}`);
});
