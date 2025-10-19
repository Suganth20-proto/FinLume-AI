import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Minus, Trash2 } from "lucide-react";
import { Session } from "@supabase/supabase-js";

interface ExpenseItem {
  id: string;
  amount: number;
  category: string;
  description: string | null;
  date: string;
}

const CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Bills & Utilities",
  "Healthcare",
  "Entertainment",
  "Education",
  "Other",
];

const Expenses = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [expensesList, setExpensesList] = useState<ExpenseItem[]>([]);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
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
      fetchExpenses();
    }
  }, [session]);

  const fetchExpenses = async () => {
    if (!session?.user) return;
    
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .eq("user_id", session.user.id)
      .order("date", { ascending: false });

    if (error) {
      toast.error("Failed to load expenses");
    } else {
      setExpensesList(data || []);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user || !category) return;

    const { error } = await supabase.from("expenses").insert({
      user_id: session.user.id,
      amount: parseFloat(amount),
      category,
      description: description || null,
      date,
    });

    if (error) {
      toast.error("Failed to add expense");
    } else {
      toast.success("Expense tracked! 📝");
      setAmount("");
      setCategory("");
      setDescription("");
      setDate(new Date().toISOString().split("T")[0]);
      fetchExpenses();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete expense");
    } else {
      toast.success("Expense deleted");
      fetchExpenses();
    }
  };

  const totalExpenses = expensesList.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <Layout>
      <div className="space-y-6 md:ml-64">
        <Card className="shadow-medium">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Minus className="w-6 h-6 text-destructive" />
              Add Expense
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddExpense} className="space-y-4">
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
                  <Label htmlFor="category">Category</Label>
                  <Select value={category} onValueChange={setCategory} required>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                    placeholder="What did you buy?"
                    className="rounded-xl"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full rounded-xl bg-gradient-accent hover:opacity-90">
                Add Expense 💸
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              <span>Expense History</span>
              <span className="text-destructive">Total: ₹{totalExpenses.toFixed(2)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expensesList.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No expenses tracked yet. Keep it up! 🎯
              </p>
            ) : (
              <div className="space-y-3">
                {expensesList.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-start p-4 bg-muted rounded-xl hover:bg-muted/80 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{item.category}</h3>
                        <span className="text-sm text-destructive font-bold">-₹{Number(item.amount).toFixed(2)}</span>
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

export default Expenses;
