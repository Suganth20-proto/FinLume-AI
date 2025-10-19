import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, TrendingDown, Wallet, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Session } from "@supabase/supabase-js";

const Dashboard = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [savingsGoal, setSavingsGoal] = useState({ target: 0, current: 0, name: "" });
  const [motivationalTip, setMotivationalTip] = useState("");

  useEffect(() => {
    const setupAuth = async () => {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        setSession(session);
        if (!session) {
          navigate("/auth");
        }
      });

      const { data: { session: currentSession } } = await supabase.auth.getSession();
      setSession(currentSession);
      if (!currentSession) {
        navigate("/auth");
      }

      return () => subscription.unsubscribe();
    };

    setupAuth();
  }, [navigate]);

  useEffect(() => {
    if (!session?.user) return;

    const fetchFinancialData = async () => {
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
        .select("*")
        .eq("user_id", session.user.id)
        .limit(1)
        .single();

      const income = incomeData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;
      const expenses = expensesData?.reduce((sum, item) => sum + Number(item.amount), 0) || 0;

      setTotalIncome(income);
      setTotalExpenses(expenses);

      if (goalsData) {
        setSavingsGoal({
          target: Number(goalsData.target_amount),
          current: Number(goalsData.current_amount),
          name: goalsData.goal_name,
        });
      }

      // Generate motivational tip
      const balance = income - expenses;
      if (balance > 0) {
        setMotivationalTip(`Great job! You've saved ₹${balance.toFixed(2)} so far! 🎉`);
      } else if (balance === 0) {
        setMotivationalTip("You're breaking even! Try to save a little this week 💪");
      } else {
        setMotivationalTip("Let's work on reducing expenses to build your savings! 🌱");
      }
    };

    fetchFinancialData();
  }, [session]);

  const balance = totalIncome - totalExpenses;
  const savingsProgress = savingsGoal.target > 0 ? (savingsGoal.current / savingsGoal.target) * 100 : 0;

  return (
    <Layout>
      <div className="space-y-6 md:ml-64">
        {/* Motivational Banner */}
        <Card className="bg-gradient-primary text-primary-foreground shadow-medium">
          <CardContent className="pt-6">
            <p className="text-lg font-medium text-center">{motivationalTip}</p>
          </CardContent>
        </Card>

        {/* Financial Overview */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="shadow-soft">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Income</CardTitle>
              <TrendingUp className="h-5 w-5 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">₹{totalIncome.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">Money coming in 📈</p>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
              <TrendingDown className="h-5 w-5 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-destructive">₹{totalExpenses.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">Money going out 📉</p>
            </CardContent>
          </Card>

          <Card className="shadow-soft md:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Current Balance</CardTitle>
              <Wallet className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${balance >= 0 ? 'text-success' : 'text-destructive'}`}>
                ₹{balance.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {balance >= 0 ? "You're doing great! 💪" : "Let's turn this around! 🌟"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Savings Goal */}
        {savingsGoal.target > 0 && (
          <Card className="shadow-soft">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Savings Goal: {savingsGoal.name}</CardTitle>
              <Target className="h-5 w-5 text-secondary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">
                  ₹{savingsGoal.current.toFixed(2)} / ₹{savingsGoal.target.toFixed(2)}
                </span>
              </div>
              <Progress value={savingsProgress} className="h-3" />
              <p className="text-sm text-center text-muted-foreground">
                {savingsProgress >= 100 ? "Goal achieved! 🎉" : `${savingsProgress.toFixed(0)}% complete`}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
