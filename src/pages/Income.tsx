import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Session } from "@supabase/supabase-js";

interface IncomeItem {
  id: string;
  amount: number;
  source: string;
  description: string | null;
  date: string;
}

const Income = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [incomeList, setIncomeList] = useState<IncomeItem[]>([]);
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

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
    if (session?.user) {
      fetchIncome();
    }
  }, [session]);

  const fetchIncome = async () => {
    if (!session?.user) return;
    
    const { data, error } = await supabase
      .from("income")
      .select("*")
      .eq("user_id", session.user.id)
      .order("date", { ascending: false });

    if (error) {
      toast.error("Failed to load income");
    } else {
      setIncomeList(data || []);
    }
  };

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    const { error } = await supabase.from("income").insert({
      user_id: session.user.id,
      amount: parseFloat(amount),
      source,
      description: description || null,
      date,
    });

    if (error) {
      toast.error("Failed to add income");
    } else {
      toast.success("Income added! 💰");
      setAmount("");
      setSource("");
      setDescription("");
      setDate(new Date().toISOString().split("T")[0]);
      fetchIncome();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("income").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete income");
    } else {
      toast.success("Income deleted");
      fetchIncome();
    }
  };

  const totalIncome = incomeList.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <Layout>
      <div className="space-y-6 md:ml-64">
        <Card className="shadow-medium">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Plus className="w-6 h-6 text-success" />
              Add Income
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddIncome} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (₹)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    placeholder="0.00"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="source">Source</Label>
                  <Input
                    id="source"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    required
                    placeholder="e.g., Freelance work, Salary"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Note (Optional)</Label>
                  <Input
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Any details..."
                    className="rounded-xl"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full rounded-xl bg-gradient-primary hover:opacity-90">
                Add Income 💰
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              <span>Income History</span>
              <span className="text-success">Total: ₹{totalIncome.toFixed(2)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {incomeList.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No income added yet. Start tracking! 📊
              </p>
            ) : (
              <div className="space-y-3">
                {incomeList.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-start p-4 bg-muted rounded-xl hover:bg-muted/80 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{item.source}</h3>
                        <span className="text-sm text-success font-bold">+₹{Number(item.amount).toFixed(2)}</span>
                      </div>
                      {item.description && (
                        <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(item.date).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(item.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Income;
