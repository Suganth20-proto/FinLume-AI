import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Send, Bot, User } from "lucide-react";
import { Session } from "@supabase/supabase-js";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const Coach = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi there! 👋 I'm your FinLume AI Coach. Click 'Send' and I'll generate a personal financial tip for you based on your current data!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const userMessage = input.trim() || "Can I get a tip?";
    if (loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      if (!session?.user) throw new Error("User not logged in");

      // --- 1. FETCH ALL FINANCIAL DATA (like on your Dashboard) ---
      const { data: incomeData } = await supabase
        .from("income")
        .select("amount")
        .eq("user_id", session.user.id);

      const { data: expensesData } = await supabase
        .from("expenses")
        .select("amount")
        .eq("user_id", session.user.id);

      const { data: goalsData } = await supabase
        .from("savings_goals")
        .select("goal_name, target_amount, current_amount")
        .eq("user_id", session.user.id)
        .limit(1)
        .single();

      const totalIncome = incomeData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
      const totalExpenses = expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
      const savingsGoal = goalsData ? {
            name: goalsData.goal_name,
            current: Number(goalsData.current_amount),
            target: Number(goalsData.target_amount)
      } : { name: "No goal set", current: 0, target: 0 };
      // ----------------------------------------------------------------

      // --- 2. CALL FUNCTION WITH CORRECT DATA ---
      const { data, error } = await supabase.functions.invoke("financial-coach", {
        body: { totalIncome, totalExpenses, savingsGoal },
      });
      // ------------------------------------------

      if (error) throw error;

      // --- 3. READ THE 'tip' FROM THE RESPONSE ---
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.tip || "Sorry, I couldn't process that. Try again!" },
      ]);
      // ---------------------------------------------

    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Failed to get response from coach");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Oops! I'm having trouble right now. Please try again later. 😅" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="md:ml-64">
        <Card className="shadow-medium h-[calc(100vh-12rem)] flex flex-col">
          <CardHeader className="border-b bg-gradient-secondary text-secondary-foreground">
            <CardTitle className="text-2xl flex items-center gap-2">
              <Bot className="w-6 h-6" />
              Smart Coach 🧠
            </CardTitle>
            <p className="text-sm opacity-90">Your friendly financial advisor</p>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-secondary flex items-center justify-center flex-shrink-0">
                    <Bot className="w-5 h-5 text-secondary-foreground" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-gradient-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
                {msg.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-secondary flex items-center justify-center flex-shrink-0">
                  <Bot className="w-5 h-5 text-secondary-foreground" />
                </div>
                <div className="bg-muted rounded-2xl px-4 py-3">
                  <p className="text-sm">Generating your personal tip... 💭</p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </CardContent>
          <div className="p-4 border-t">
            <form onSubmit={handleSend} className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Press send to get a financial tip..."
                className="rounded-xl flex-1"
              />
              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-gradient-primary hover:opacity-90"
              >
                <Send className="w-5 h-5" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Coach;