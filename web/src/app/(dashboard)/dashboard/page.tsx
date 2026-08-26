"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import {
  Wallet, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Target
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import type { Account, Transaction, Budget, Goal, AiInsight } from "@/lib/types";

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [insights, setInsights] = useState<AiInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      await loadData(user.id);
    };
    checkAuth();
  }, []);

  const loadData = async (userId: string) => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];

    const [accRes, txRes, budRes, goalRes, insRes] = await Promise.all([
      supabase.from("accounts").select("*").eq("user_id", userId),
      supabase.from("transactions").select("*, categories(*)").eq("user_id", userId).gte("transaction_date", startOfMonth).order("transaction_date", { ascending: false }).limit(10),
      supabase.from("budgets").select("*, categories(*)").eq("user_id", userId),
      supabase.from("goals").select("*").eq("user_id", userId).eq("is_completed", false),
      supabase.from("ai_insights").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
    ]);

    setAccounts(accRes.data || []);
    setTransactions(txRes.data || []);
    setBudgets(budRes.data || []);
    setGoals(goalRes.data || []);
    setInsights(insRes.data || []);
    setLoading(false);
  };

  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);
  const monthIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const monthExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const netCashFlow = monthIncome - monthExpense;

  const categoryData = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc: Record<string, number>, t) => {
      const cat = t.categories?.name || "Lainnya";
      acc[cat] = (acc[cat] || 0) + Number(t.amount);
      return acc;
    }, {});

  const pieData = Object.entries(categoryData).map(([name, value]) => ({ name, value }));

  const COLORS = ["#6366f1", "#8b5cf6", "#a855f7", "#d946ef", "#ec4899", "#f43f5e", "#f97316", "#eab308"];

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Saldo</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalBalance)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pemasukan</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{formatCurrency(monthIncome)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pengeluaran</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{formatCurrency(monthExpense)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Arus Kas</CardTitle>
            {netCashFlow >= 0 ? (
              <ArrowUpRight className="h-4 w-4 text-emerald-500" />
            ) : (
              <ArrowDownRight className="h-4 w-4 text-red-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netCashFlow >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {formatCurrency(Math.abs(netCashFlow))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pengeluaran per Kategori</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-10">Belum ada data</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transaksi Terakhir</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${tx.type === "income" ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                      {tx.type === "income" ? (
                        <ArrowUpRight size={14} className="text-emerald-500" />
                      ) : (
                        <ArrowDownRight size={14} className="text-red-500" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{tx.description || tx.categories?.name}</p>
                      <p className="text-xs text-muted-foreground">{tx.transaction_date}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-medium ${tx.type === "income" ? "text-emerald-500" : "text-red-500"}`}>
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(Number(tx.amount))}
                  </span>
                </div>
              ))}
              {transactions.length === 0 && (
                <p className="text-center text-muted-foreground py-10">Belum ada transaksi</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {budgets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progress Anggaran</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {budgets.map((b) => {
                const spent = transactions
                  .filter((t) => t.type === "expense" && t.category_id === b.category_id)
                  .reduce((s, t) => s + Number(t.amount), 0);
                const pct = Math.min(100, (spent / Number(b.amount)) * 100);
                return (
                  <div key={b.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{b.categories?.name || "Total"}</span>
                      <span>{formatCurrency(spent)} / {formatCurrency(Number(b.amount))}</span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : "bg-primary"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {goals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target size={18} /> Target Tabungan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {goals.map((g) => {
                const pct = Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100);
                return (
                  <div key={g.id} className="rounded-lg border p-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium">{g.name}</span>
                      <span className="text-muted-foreground">{pct.toFixed(0)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden mb-2">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(Number(g.current_amount))} / {formatCurrency(Number(g.target_amount))}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.map((ins) => (
                <div key={ins.id} className="flex gap-3 rounded-lg border p-3">
                  <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    ins.insight_type === "alert" ? "bg-red-500/10 text-red-500" :
                    ins.insight_type === "anomaly" ? "bg-amber-500/10 text-amber-500" :
                    ins.insight_type === "trend" ? "bg-blue-500/10 text-blue-500" :
                    "bg-emerald-500/10 text-emerald-500"
                  }`}>
                    {ins.insight_type === "alert" ? "!" : ins.insight_type === "anomaly" ? "~" : ins.insight_type === "trend" ? "^" : "i"}
                  </div>
                  <p className="text-sm">{ins.content}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
