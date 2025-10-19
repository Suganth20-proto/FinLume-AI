import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis } from "recharts";
import { Session } from "@supabase/supabase-js";

interface CategoryData {
  name: string;
  value: number;
}

const COLORS = ["#10b981", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899", "#6366f1", "#84cc16"];

const Insights = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);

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
      fetchInsights();
    }
  }, [session]);

  const fetchInsights = async () => {
    if (!session?.user) return;

    // Fetch expenses by category
    const { data: expenses } = await supabase
      .from("expenses")
      .select("category, amount")
      .eq("user_id", session.user.id);

    if (expenses) {
      const categoryMap = new Map<string, number>();
      expenses.forEach((exp) => {
        const current = categoryMap.get(exp.category) || 0;
        categoryMap.set(exp.category, current + Number(exp.amount));
      });

      const chartData = Array.from(categoryMap.entries()).map(([name, value]) => ({
        name,
        value,
      }));
      setCategoryData(chartData);
    }

    // Fetch monthly income vs expenses
    const { data: income } = await supabase
      .from("income")
      .select("amount, date")
      .eq("user_id", session.user.id);

    const { data: expenseData } = await supabase
      .from("expenses")
      .select("amount, date")
      .eq("user_id", session.user.id);

    if (income && expenseData) {
      const monthMap = new Map<string, { income: number; expenses: number }>();

      income.forEach((item) => {
        const month = new Date(item.date).toLocaleDateString("en-US", { month: "short" });
        const current = monthMap.get(month) || { income: 0, expenses: 0 };
        monthMap.set(month, { ...current, income: current.income + Number(item.amount) });
      });

      expenseData.forEach((item) => {
        const month = new Date(item.date).toLocaleDateString("en-US", { month: "short" });
        const current = monthMap.get(month) || { income: 0, expenses: 0 };
        monthMap.set(month, { ...current, expenses: current.expenses + Number(item.amount) });
      });

      const monthlyChartData = Array.from(monthMap.entries()).map(([month, data]) => ({
        month,
        income: data.income,
        expenses: data.expenses,
      }));
      setMonthlyData(monthlyChartData);
    }
  };

  return (
    <Layout>
      <div className="space-y-6 md:ml-64">
        <Card className="shadow-medium">
          <CardHeader>
            <CardTitle className="text-2xl">Spending by Category 🥧</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No expense data yet. Start tracking to see insights! 📊
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ₹${entry.value.toFixed(0)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-medium">
          <CardHeader>
            <CardTitle className="text-2xl">Income vs Expenses 📊</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyData.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No data available. Keep tracking! 💪
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} />
                  <Legend />
                  <Bar dataKey="income" fill="#10b981" name="Income" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-soft bg-gradient-secondary text-secondary-foreground">
          <CardContent className="pt-6">
            <p className="text-center text-lg font-medium">
              💡 Tip: Review your spending patterns regularly to identify areas where you can save more!
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Insights;
