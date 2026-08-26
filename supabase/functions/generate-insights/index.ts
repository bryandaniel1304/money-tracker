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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openaiKey = Deno.env.get("OPENAI_API_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0];
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split("T")[0];

    const [currentTx, lastTx, budgets, goals] = await Promise.all([
      supabase.from("transactions")
        .select("amount, type, description, transaction_date, categories(name, type)")
        .eq("user_id", user.id)
        .gte("transaction_date", currentMonthStart),
      supabase.from("transactions")
        .select("amount, type, description, transaction_date, categories(name, type)")
        .eq("user_id", user.id)
        .gte("transaction_date", lastMonthStart)
        .lte("transaction_date", lastMonthEnd),
      supabase.from("budgets")
        .select("amount, period, categories(name, id)")
        .eq("user_id", user.id),
      supabase.from("goals")
        .select("name, target_amount, current_amount, target_date, id")
        .eq("user_id", user.id)
        .eq("is_completed", false),
    ]);

    const currentExpenses = (currentTx.data || []).filter((t) => t.type === "expense");
    const lastExpenses = (lastTx.data || []).filter((t) => t.type === "expense");
    const currentIncome = (currentTx.data || []).filter((t) => t.type === "income");

    const totalCurrentExpense = currentExpenses.reduce((s, t) => s + Number(t.amount), 0);
    const totalLastExpense = lastExpenses.reduce((s, t) => s + Number(t.amount), 0);
    const totalCurrentIncome = currentIncome.reduce((s, t) => s + Number(t.amount), 0);

    const categoryCurrent = currentExpenses.reduce((acc: Record<string, number>, t) => {
      const cat = t.categories?.name || "Lainnya";
      acc[cat] = (acc[cat] || 0) + Number(t.amount);
      return acc;
    }, {});

    const categoryLast = lastExpenses.reduce((acc: Record<string, number>, t) => {
      const cat = t.categories?.name || "Lainnya";
      acc[cat] = (acc[cat] || 0) + Number(t.amount);
      return acc;
    }, {});

    const budgetStatus = budgets.data?.map((b) => {
      const spent = categoryCurrent[b.categories?.name || ""] || 0;
      return {
        category: b.categories?.name,
        budget: Number(b.amount),
        spent,
        percent: Math.round((spent / Number(b.amount)) * 100),
      };
    }) || [];

    const prompt = `Analyze this Indonesian user's financial data and generate 3-5 actionable insights.

Current Month Data:
- Total expenses: Rp ${totalCurrentExpense.toLocaleString("id-ID")}
- Total income: Rp ${totalCurrentIncome.toLocaleString("id-ID")}
- Expense by category: ${Object.entries(categoryCurrent).map(([k, v]) => `${k}: Rp ${v.toLocaleString("id-ID")}`).join(", ")}

Last Month Data:
- Total expenses: Rp ${totalLastExpense.toLocaleString("id-ID")}
- Expense by category: ${Object.entries(categoryLast).map(([k, v]) => `${k}: Rp ${v.toLocaleString("id-ID")}`).join(", ")}

Budget Status:
${budgetStatus.map((b) => `${b.category}: Rp ${b.spent.toLocaleString("id-ID")} / Rp ${b.budget.toLocaleString("id-ID")} (${b.percent}%)`).join("\n")}

Active Goals:
${goals.data?.map((g) => `${g.name}: Rp ${Number(g.current_amount).toLocaleString("id-ID")} / Rp ${Number(g.target_amount).toLocaleString("id-ID")}`).join("\n") || "None"}

Generate insights as a JSON array. Each insight must have:
{
  "insight_type": "anomaly" | "trend" | "suggestion" | "alert",
  "content": "<concise insight in Indonesian, max 2 sentences>"
}

Types:
- anomaly: unusual spending pattern detected
- trend: pattern over time (spending up/down, category shift)
- suggestion: actionable financial advice
- alert: budget nearly exceeded or goal at risk

Return ONLY the JSON array.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    const completion = await response.json();
    const content = completion.choices[0]?.message?.content?.trim() || "";

    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error("Failed to parse AI response");

    const insights = JSON.parse(jsonMatch[0]);

    const insightRows = insights.map((insight: { insight_type: string; content: string }) => ({
      user_id: user.id,
      insight_type: insight.insight_type,
      content: insight.content,
    }));

    await supabase.from("ai_insights").insert(insightRows);

    return new Response(JSON.stringify({ insights: insightRows }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
