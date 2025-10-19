import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { OpenAI } from "https://esm.sh/openai@4.17.0";

// This is the function that will be called when the frontend invokes the 'financial-coach' function.
serve(async (req) => {
  // 1. Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  try {
    // 2. Get the OpenAI API key from the secrets
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

    if (!OPENAI_API_KEY) {
      throw new Error("Missing OPENAI_API_KEY secret in Supabase.");
    }

    // 3. Get the user's financial data sent from the frontend
    const { totalIncome, totalExpenses, savingsGoal } = await req.json();

    // 4. Initialize the OpenAI client
    const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

    // 5. Create a clear and concise prompt for the AI
    const prompt = `
      You are a friendly and encouraging financial coach.
      Based on the following financial data for a user in India (amounts are in INR), provide one short, actionable, and motivational tip.
      Keep the tip under 40 words.

      - Total Monthly Income: ₹${totalIncome}
      - Total Monthly Expenses: ₹${totalExpenses}
      - Savings Goal: ${savingsGoal.name} (₹${savingsGoal.current} / ₹${savingsGoal.target})

      Give a helpful tip based on their situation.
    `;

    // 6. Make the API call to OpenAI
    const chatCompletion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo", // This is a cost-effective and fast model
      messages: [{ role: "user", content: prompt }],
      max_tokens: 60,
    });

    const aiResponse = chatCompletion.choices[0].message.content;

    // 7. Return the AI's response to the frontend
    return new Response(JSON.stringify({ tip: aiResponse }), {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    // 8. Handle any errors that occur
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    });
  }
});