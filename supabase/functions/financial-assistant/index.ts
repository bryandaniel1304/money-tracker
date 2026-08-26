import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { message, history } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openaiKey = Deno.env.get("OPENAI_API_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

    const [accountsRes, txRes, budgetsRes, goalsRes] = await Promise.all([
      supabase.from("accounts").select("name, type, balance").eq("user_id", user.id),
      supabase.from("transactions")
        .select("amount, type, description, transaction_date, categories(name, type)")
        .eq("user_id", user.id)
        .gte("transaction_date", startOfMonth)
        .lte("transaction_date", endOfMonth)
        .order("transaction_date", { ascending: false }),
      supabase.from("budgets")
        .select("amount, period, categories(name)")
        .eq("user_id", user.id),
      supabase.from("goals")
        .select("name, target_amount, current_amount, target_date")
        .eq("user_id", user.id),
    ]);

    const accounts = accountsRes.data || [];
    const transactions = txRes.data || [];
    const budgets = budgetsRes.data || [];
    const goals = goalsRes.data || [];

    const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);
    const monthIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const monthExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const categoryBreakdown = transactions
      .filter((t) => t.type === "expense")
      .reduce((acc: Record<string, number>, t) => {
        const cat = t.categories?.name || "Lainnya";
        acc[cat] = (acc[cat] || 0) + Number(t.amount);
        return acc;
      }, {});

    const chatHistory = history?.slice(-10).map(
      (h: { role: string; message: string }) => `${h.role}: ${h.message}`
    ).join("\n") || "";

    const userData = `
User Financial Summary:
- Total balance across accounts: Rp ${totalBalance.toLocaleString("id-ID")}
- Accounts: ${accounts.map((a) => `${a.name} (${a.type}): Rp ${Number(a.balance).toLocaleString("id-ID")}`).join(", ")}
- This month income: Rp ${monthIncome.toLocaleString("id-ID")}
- This month expense: Rp ${monthExpense.toLocaleString("id-ID")}
- Net cash flow: Rp ${(monthIncome - monthExpense).toLocaleString("id-ID")}
- Top expense categories: ${Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => `${cat}: Rp ${amt.toLocaleString("id-ID")}`).join(", ")}
- Active budgets: ${budgets.map((b) => `${b.categories?.name || "Total"}: Rp ${Number(b.amount).toLocaleString("id-ID")}/${b.period}`).join(", ") || "None"}
- Savings goals: ${goals.map((g) => `${g.name}: Rp ${Number(g.current_amount).toLocaleString("id-ID")}/${Number(g.target_amount).toLocaleString("id-ID")}`).join(", ") || "None"}
- Recent transactions (this month): ${transactions.slice(0, 10).map((t) => `${t.transaction_date}: ${t.description} Rp ${Number(t.amount).toLocaleString("id-ID")} (${t.categories?.name})`).join("; ")}

Date: ${now.toISOString().split("T")[0]}
Currency: IDR (Indonesian Rupiah)`;

    const systemPrompt = `You are a friendly and helpful financial assistant for an Indonesian user. You have access to their real financial data and should provide personalized advice.

Guidelines:
- Always respond in the same language the user uses (Indonesian or English)
- Be concise but helpful
- Use the financial data provided to give specific, grounded advice
- Format currency as Rp X.xxx.xxx
- You can help with budgeting, spending analysis, savings tips, and financial planning
- If asked about specific transactions, refer to the actual data
- Be encouraging about positive financial habits
- Gently warn about overspending patterns`;

    const messages = [
      { role: "system", content: `${systemPrompt}\n\n${userData}` },
      ...(chatHistory ? [{ role: "user", content: `Previous conversation:\n${chatHistory}` }] : []),
      { role: "user", content: message },
    ];

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    const completion = await response.json();
    const reply = completion.choices[0]?.message?.content || "Maaf, saya tidak bisa memproses pertanyaan Anda saat ini.";

    await supabase.from("ai_chat_history").insert([
      { user_id: user.id, role: "user", message },
      { user_id: user.id, role: "assistant", message: reply },
    ]);

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
