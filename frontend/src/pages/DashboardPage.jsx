import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { dashboardAPI } from '../services/api';
import StatCard from '../components/StatCard';
import TransactionTable from '../components/TransactionTable';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatMonth } from '../utils/formatters';

const PIE_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#ec4899',
];

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryExpenses, setCategoryExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [sumRes, monthRes, catRes] = await Promise.all([
          dashboardAPI.getSummary(),
          dashboardAPI.getMonthlySummary(),
          dashboardAPI.getCategoryExpenses(),
        ]);
        setSummary(sumRes.data.data);
        setMonthlyData(monthRes.data.data);
        setCategoryExpenses(catRes.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner text="Loading financial overview..." />;

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm">
        {error}
      </div>
    );
  }

  const netCurrentMonth =
    (summary?.current_month_income || 0) - (summary?.current_month_expenses || 0);

  return (
    <div className="space-y-6">
      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Balance"
          value={formatCurrency(summary?.total_balance)}
          subtitle="All-time net balance"
          icon={Wallet}
          variant="indigo"
        />
        <StatCard
          title="Total Income"
          value={formatCurrency(summary?.total_income)}
          subtitle={`This month: ${formatCurrency(summary?.current_month_income)}`}
          icon={TrendingUp}
          variant="emerald"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(summary?.total_expenses)}
          subtitle={`This month: ${formatCurrency(summary?.current_month_expenses)}`}
          icon={TrendingDown}
          variant="rose"
        />
        <StatCard
          title="Monthly Budget"
          value={formatCurrency(summary?.monthly_budget)}
          subtitle={formatMonth(summary?.current_month)}
          icon={PiggyBank}
          variant="violet"
        />
      </div>

      {/* Charts Row 1: Income vs Expenses + Monthly Expense Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Income vs Expenses</h2>
            <p className="text-xs text-slate-500">Monthly comparison from recorded transactions</p>
          </div>
          {monthlyData.length === 0 ? (
            <EmptyState title="No monthly data yet" description="Add income or expense records to view trends." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Monthly Expense Trend</h2>
            <p className="text-xs text-slate-500">Track how your monthly spending evolves</p>
          </div>
          {monthlyData.length === 0 ? (
            <EmptyState title="No expense trend yet" description="Record expenses to visualize your spending trend." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Category Pie Chart + Current Month Summary & Budget Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category-wise Expense Pie Chart */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Category-wise Expenses</h2>
            <p className="text-xs text-slate-500">{formatMonth(summary?.current_month)}</p>
          </div>
          {categoryExpenses.length === 0 ? (
            <EmptyState
              title="No expenses this month"
              description="Expenses recorded this month will appear here."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryExpenses}
                    dataKey="total_amount"
                    nameKey="category_name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {categoryExpenses.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Current Month Summary + Budget Progress */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Current Month Summary ({formatMonth(summary?.current_month)})
                </h2>
                <p className="text-xs text-slate-500">Income, spending, and active budget limits</p>
              </div>
              <Link
                to="/budgets"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Manage Budgets <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <p className="text-xs font-medium text-emerald-700">Month Income</p>
                <p className="text-lg font-bold text-emerald-800 mt-0.5">
                  {formatCurrency(summary?.current_month_income)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-100">
                <p className="text-xs font-medium text-rose-700">Month Expenses</p>
                <p className="text-lg font-bold text-rose-800 mt-0.5">
                  {formatCurrency(summary?.current_month_expenses)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                <p className="text-xs font-medium text-indigo-700">Net Savings</p>
                <p className="text-lg font-bold text-indigo-800 mt-0.5">
                  {formatCurrency(netCurrentMonth)}
                </p>
              </div>
            </div>

            {/* Budget Progress Bars */}
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Budget Progress Indicators
            </h3>
            {!summary?.budget_progress || summary.budget_progress.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No budgets set for {formatMonth(summary?.current_month)}.{' '}
                <Link to="/budgets" className="text-indigo-600 font-medium hover:underline">
                  Create a budget
                </Link>
              </p>
            ) : (
              <div className="space-y-3.5">
                {summary.budget_progress.map((b) => {
                  const pct = Math.min(b.usage_percentage, 100);
                  const isExceeded = b.usage_percentage >= 100;
                  const isWarning = b.usage_percentage >= 80 && !isExceeded;
                  const barColor = isExceeded
                    ? 'bg-rose-500'
                    : isWarning
                    ? 'bg-amber-500'
                    : 'bg-indigo-600';

                  return (
                    <div key={b.budget_id}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <div className="flex items-center gap-2 font-medium text-slate-800">
                          <span>{b.category_name}</span>
                          {(isExceeded || isWarning) && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isExceeded
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3" />
                              {isExceeded ? 'Exceeded' : 'Near Limit'}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-600 font-medium">
                          {formatCurrency(b.amount_spent)} / {formatCurrency(b.budget_amount)} ({b.usage_percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Transactions</h2>
            <p className="text-xs text-slate-500">Latest financial activity</p>
          </div>
          <Link
            to="/transactions"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {!summary?.recent_transactions || summary.recent_transactions.length === 0 ? (
          <EmptyState
            title="No transactions recorded"
            description="Add your first income or expense to see it here."
          />
        ) : (
          <TransactionTable
            transactions={summary.recent_transactions}
            showActions={false}
          />
        )}
      </div>
    </div>
  );
}
