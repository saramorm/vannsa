import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { order } = await req.json();

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      console.error("Telegram credentials missing");
      return NextResponse.json({ error: "Notification config missing" }, { status: 500 });
    }

    const itemsText = order.items
      .map((item: any) => `- ${item.name} x${item.quantity} ($${(item.price * item.quantity).toFixed(2)})`)
      .join("\n");

    const message = `
🧁 *New Order from VANNSA Bakery*
--------------------------------
${itemsText}
--------------------------------
*Subtotal:* $${order.subtotal.toFixed(2)}
*Tax (5%):* $${order.tax.toFixed(2)}
*Total:* $${order.total.toFixed(2)}

*Cashier:* ${order.cashier}
*Date:* ${new Date().toLocaleString()}
    `;

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "Markdown",
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Telegram API error:", errorData);
      return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Checkout API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
