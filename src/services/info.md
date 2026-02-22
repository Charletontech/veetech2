Great — that's an ideal setup for Paystack subscription integration. Since you're using **Node.js** on the backend and **HTML/CSS/JS** on the frontend, I’ll give you a **complete working integration plan** for monthly subscriptions.

---

## 🔁 GOAL: Monthly Subscription Flow with Paystack

### Key Features:

- Customer pays once using Paystack Inline
- You get an **authorization code** to subscribe them to a **monthly plan**
- You handle subscription lifecycle using **webhooks**

---

## ✅ Step-by-Step Integration (Node.js + HTML/JS)

---

### 🔹 1. **Create a Subscription Plan** (One-time setup)

This can be done manually in Paystack Dashboard:

> **Dashboard → Plans → Create Plan**

Set:

- **Plan Name:** Monthly Plan
- **Interval:** Monthly
- **Amount:** e.g. ₦5000
- Get the **Plan Code**, e.g., `PLN_abc123xyz`

OR, create via API (optional):

```js
const axios = require("axios");

const createPlan = async () => {
  const res = await axios.post(
    "https://api.paystack.co/plan",
    {
      name: "Monthly Plan",
      interval: "monthly",
      amount: 500000, // amount in kobo
    },
    {
      headers: {
        Authorization: `Bearer YOUR_SECRET_KEY`,
      },
    }
  );
  console.log(res.data);
};

createPlan();
```

---

### 🔹 2. **Frontend: Collect Payment via Paystack Inline**

```html
<!-- index.html -->
<!DOCTYPE html>
<html>
  <head>
    <title>Subscribe</title>
    <script src="https://js.paystack.co/v1/inline.js"></script>
  </head>
  <body>
    <h2>Subscribe for ₦5000/month</h2>
    <input type="email" id="email" placeholder="Your Email" />
    <button onclick="payWithPaystack()">Subscribe Now</button>

    <script>
      function payWithPaystack() {
        const email = document.getElementById("email").value;

        let handler = PaystackPop.setup({
          key: "YOUR_PUBLIC_KEY", // Replace with your Paystack public key
          email: email,
          amount: 500000, // in kobo (₦5000)
          callback: function (response) {
            // Send the payment reference to your backend to verify
            fetch("/api/subscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                reference: response.reference,
                email: email,
              }),
            })
              .then((res) => res.json())
              .then((data) => alert("Subscribed successfully!"))
              .catch((err) => alert("Error subscribing"));
          },
          onClose: function () {
            alert("Transaction was not completed, window closed.");
          },
        });

        handler.openIframe();
      }
    </script>
  </body>
</html>
```

---

### 🔹 3. **Backend: Verify Payment + Subscribe Customer**

#### Setup Express backend

```bash
npm init -y
npm install express axios body-parser
```

#### `server.js`

```js
const express = require("express");
const axios = require("axios");
const bodyParser = require("body-parser");

const app = express();
const PORT = 3000;

const PAYSTACK_SECRET = "sk_test_xxx"; // Replace with your secret key
const PLAN_CODE = "PLN_abc123xyz"; // Replace with your plan code

app.use(bodyParser.json());
app.use(express.static("public")); // Serve index.html from 'public' folder

// POST /api/subscribe
app.post("/api/subscribe", async (req, res) => {
  const { reference, email } = req.body;

  try {
    // 1. Verify the transaction
    const verifyRes = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
        },
      }
    );

    const data = verifyRes.data.data;

    if (data.status !== "success") {
      return res.status(400).json({ error: "Payment not successful" });
    }

    const authCode = data.authorization.authorization_code;

    // 2. Subscribe the customer
    const subRes = await axios.post(
      "https://api.paystack.co/subscription",
      {
        customer: email,
        authorization: authCode,
        plan: PLAN_CODE,
      },
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
        },
      }
    );

    return res.json({
      message: "Subscription successful",
      subscription: subRes.data,
    });
  } catch (err) {
    console.error(err.response?.data || err.message);
    return res.status(500).json({ error: "Subscription failed" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

Put your `index.html` in a `public/` folder to be served by Express.

---

### 🔹 4. **(Optional but Recommended) Webhooks**

Paystack will notify you of subscription events like:

- `invoice.create`
- `invoice.payment_success`
- `invoice.payment_failed`

#### Example webhook endpoint:

```js
app.post("/api/webhook", (req, res) => {
  const event = req.body;

  if (event.event === "invoice.payment_success") {
    const customerEmail = event.data.customer.email;
    console.log(`Payment successful for ${customerEmail}`);
    // Update your DB to reflect payment status
  }

  res.sendStatus(200);
});
```

➡️ Set your webhook URL in your Paystack dashboard.

---

## ✅ Done!

Now you have a full working **monthly subscription** setup:

- ✅ User pays via frontend
- ✅ You verify payment
- ✅ You subscribe them to your plan
- ✅ Paystack charges them monthly using saved card
- ✅ You track status via webhooks

---

Do you want this as a GitHub boilerplate repo or need help deploying to something like **Render**, **Vercel**, or **Heroku**?

That's a **great question**, and it's important to understand because this part is the **bridge** between your frontend and backend for handling subscription.

Let’s break it down:

---

## 🔍 What is `response` in `callback: function(response) { ... }`?

In this part of the code:

```js
callback: function(response) {
  // Send the payment reference to your backend to verify
  fetch('/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reference: response.reference,
      email: email
    })
  })
}
```

The `response` is **automatically passed** by **Paystack's Inline script** when the customer **successfully completes the payment**.

You don’t need to define it — Paystack injects it into the callback.

---

### ✅ What’s inside `response`?

When the payment is completed, Paystack calls your `callback` function and gives you a response like this:

```js
{
  status: "success",
  reference: "abc123xyz",  // This is the transaction reference
  transaction: "123456",
  message: "Approved"
}
```

So, in this case:

- `response.reference` is the **transaction reference**
- It's the **unique ID** for that payment
- You send this to your **Node.js backend** to verify the payment with Paystack API

---

### 🔁 The Flow Looks Like This:

1. User clicks **"Subscribe Now"**
2. `PaystackPop.setup(...)` is called → payment window opens
3. User enters card details and pays
4. **Paystack calls your `callback(response)` function**
5. You send `response.reference` to your backend
6. Backend verifies it with Paystack, gets `authorization_code`
7. Backend subscribes the customer using the `authorization_code`

---

## 📌 Final Clarification

> ❓ Will `response` be undefined?

**No**, as long as the customer completes payment and the `callback` is triggered, **Paystack guarantees** that the `response` object will be passed into the function.

If the user closes the window before paying, `callback()` will not run. Instead, the `onClose()` handler will run.

```js
onClose: function() {
  alert('Transaction was not completed, window closed.');
}
```

---

## ✅ TL;DR

- `response` is passed **by Paystack**, automatically
- It contains `reference`, which is your transaction ID
- You send this to your backend to complete the subscription

---

Would you like me to **log the full `response` object** to the console in the code so you can see exactly what Paystack returns after payment?
