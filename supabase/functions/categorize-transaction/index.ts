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
    const { description, type } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openaiKey = Deno.env.get("OPENAI_API_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, type")
      .or(`user_id.eq.${user.id},user_id.is.null`)
      .eq("type", type || "expense");

    const { data: recentTx } = await supabase
      .from("transactions")
      .select("description, category_id, categories(name)")
      .eq("user_id", user.id)
      .not("category_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(50);

    const historyText = recentTx?.map(
      (t) => `"${t.description}" → ${t.categories?.name}`
    ).join("\n") || "No history yet";

    const categoryList = categories?.map((c) => `${c.name} (id: ${c.id})`).join(", ") || "";

    const prompt = `You are a transaction categorizer. Based on the description and the user's past categorization history, suggest the best category.

Available categories: ${categoryList}

User's past categorizations:
${historyText}

New transaction description: "${description}"
Transaction type: ${type || "expense"}

Return ONLY a JSON object:
{
  "category_id": "<uuid of best matching category>",
  "category_name": "<name of matched category>",
  "confidence": <0.0 to 1.0>
}

Return ONLY the JSON, no explanation.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
        max_tokens: 200,
      }),
    });

    const completion = await response.json();
    const content = completion.choices[0]?.message?.content?.trim() || "";

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Failed to parse AI response");

    const parsed = JSON.parse(jsonMatch[0]);

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
