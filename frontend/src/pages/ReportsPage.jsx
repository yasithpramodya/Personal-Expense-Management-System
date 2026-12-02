import { useState, useEffect, useCallback } from 'react';
import { Download, BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { reportsAPI, categoriesAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate, exportToCSV, getTodayISO } from '../utils/formatters';

const REPORT_TABS = [
  { id: 'income-vs-expense', label: 'Income vs Expense' },
  { id: 'monthly-income', label: 'Monthly Income' },
  { id: 'monthly-expense', label: 'Monthly Expense' },
  { id: 'category-expense', label: 'Category-wise Expense' },
  { id: 'payment-method', label: 'Payment Method' },
  { id: 'custom-date', label: 'Custom Date Range' },
];

const COLORS = ['#6366f1', '#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e'];

export default function ReportsPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('income-vs-expense');
  const [loading, setLoading] = useState(true);

  // Filters
  const currentYear = String(new Date().getFullYear());
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState('');
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(getTodayISO());
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState([]);

  // Report Data
  const [monthlyRows, setMonthlyRows] = useState([]);
  const [categoryRows, setCategoryRows] = useState([]);
  const [pmRows, setPmRows] = useState([]);
  const [customData, setCustomData] = useState({ summary: {}, transactions: [] });

  useEffect(() => {
    categoriesAPI.getAll().then((res) => setCategories(res.data.data)).catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      if (
        activeTab === 'income-vs-expense' ||
        activeTab === 'monthly-income' ||
        activeTab === 'monthly-expense'
      ) {
        const res = await reportsAPI.getMonthly({ year: year || undefined });
        setMonthlyRows(res.data.data);
      } else if (activeTab === 'category-expense') {
        const res = await reportsAPI.getCategory({
          year: year || undefined,
          month: month || undefined,
          type: 'EXPENSE',
        });
        setCategoryRows(res.data.data);
      } else if (activeTab === 'payment-method') {
        const res = await reportsAPI.getPaymentMethod({
          year: year || undefined,
          month: month || undefined,
        });
        setPmRows(res.data.data);
      } else if (activeTab === 'custom-date') {
        const res = await reportsAPI.getCustomDate({
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          category_id: categoryId || undefined,
        });
        setCustomData(res.data.data);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, year, month, startDate, endDate, categoryId, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCSV = () => {
    if (activeTab === 'income-vs-expense') {
      exportToCSV(`income_vs_expense_${year || 'all'}.csv`, monthlyRows);
    } else if (activeTab === 'monthly-income') {
      exportToCSV(
        `monthly_income_${year || 'all'}.csv`,
        monthlyRows.map((r) => ({ month: r.month, total_income: r.total_income }))
      );
    } else if (activeTab === 'monthly-expense') {
      exportToCSV(
        `monthly_expense_${year || 'all'}.csv`,
        monthlyRows.map((r) => ({ month: r.month, total_expense: r.total_expense }))
      );
    } else if (activeTab === 'category-expense') {
      exportToCSV(`category_expense_report.csv`, categoryRows);
    } else if (activeTab === 'payment-method') {
      exportToCSV(`payment_method_report.csv`, pmRows);
    } else if (activeTab === 'custom-date') {
      exportToCSV(`custom_date_report_${startDate}_to_${endDate}.csv`, customData.transactions);
    }
    showToast('Report exported to CSV.');
  };

  const totalIncomeSum = monthlyRows.reduce((s, r) => s + Number(r.total_income), 0);
  const totalExpenseSum = monthlyRows.reduce((s, r) => s + Number(r.total_expense), 0);
  const categoryTotalSum = categoryRows.reduce((s, r) => s + Number(r.total_amount), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Financial Reports</h2>
          <p className="text-sm text-slate-500">
            Analyze income, expenses, categories, and payment methods from your MySQL records.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold shadow-sm transition"
        >
          <Download className="w-4 h-4 text-indigo-600" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contextual Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        {activeTab !== 'custom-date' ? (
          <>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">Year:</label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Years</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
            </div>
            {(activeTab === 'category-expense' || activeTab === 'payment-method') && (
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-700">Month:</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>
                      {new Date(2026, m - 1, 1).toLocaleString('en-US', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">Category:</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name} ({c.category_type})
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {/* Report Content */}
      {loading ? (
        <LoadingSpinner text="Generating report..." />
      ) : (
        <>
          {/* 1, 2, 4: Monthly Reports */}
          {(activeTab === 'income-vs-expense' ||
            activeTab === 'monthly-income' ||
            activeTab === 'monthly-expense') && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Total Income</p>
                  <p className="text-xl font-bold text-emerald-600 mt-1">
                    {formatCurrency(totalIncomeSum)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Total Expenses</p>
                  <p className="text-xl font-bold text-rose-600 mt-1">
                    {formatCurrency(totalExpenseSum)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Net Balance</p>
                  <p className="text-xl font-bold text-indigo-600 mt-1">
                    {formatCurrency(totalIncomeSum - totalExpenseSum)}
                  </p>
                </div>
              </div>

              {monthlyRows.length === 0 ? (
                <EmptyState icon={BarChart3} title="No data for selected period" />
              ) : (
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(v) => formatCurrency(v)} />
                        <Legend />
                        {(activeTab === 'income-vs-expense' || activeTab === 'monthly-income') && (
                          <Bar dataKey="total_income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                        )}
                        {(activeTab === 'income-vs-expense' || activeTab === 'monthly-expense') && (
                          <Bar dataKey="total_expense" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3: Category-wise Expense Report */}
          {activeTab === 'category-expense' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Total Categorized Expenses</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  {formatCurrency(categoryTotalSum)}
                </p>
              </div>
              {categoryRows.length === 0 ? (
                <EmptyState title="No category expenses found" />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryRows}
                          dataKey="total_amount"
                          nameKey="category_name"
                          cx="50%"
                          cy="50%"
                          outerRadius={95}
                          label
                        >
                          {categoryRows.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatCurrency(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          <th className="py-3 px-4 font-semibold text-slate-600">Category</th>
                          <th className="py-3 px-4 font-semibold text-slate-600 text-right">Txns</th>
                          <th className="py-3 px-4 font-semibold text-slate-600 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {categoryRows.map((row) => (
                          <tr key={row.category_id}>
                            <td className="py-3 px-4 font-medium text-slate-900">{row.category_name}</td>
                            <td className="py-3 px-4 text-right text-slate-600">{row.transaction_count}</td>
                            <td className="py-3 px-4 text-right font-semibold text-rose-600">
                              {formatCurrency(row.total_amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5: Payment Method Report */}
          {activeTab === 'payment-method' && (
            <div className="space-y-5">
              {pmRows.length === 0 ? (
                <EmptyState title="No payment method activity found" />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="py-3.5 px-4 font-semibold text-slate-600">Payment Method</th>
                        <th className="py-3.5 px-4 font-semibold text-slate-600 text-right">Transactions</th>
                        <th className="py-3.5 px-4 font-semibold text-slate-600 text-right">Total Income</th>
                        <th className="py-3.5 px-4 font-semibold text-slate-600 text-right">Total Expense</th>
                        <th className="py-3.5 px-4 font-semibold text-slate-600 text-right">Total Volume</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pmRows.map((row) => (
                        <tr key={row.payment_method_id}>
                          <td className="py-3.5 px-4 font-semibold text-slate-900">{row.method_name}</td>
                          <td className="py-3.5 px-4 text-right text-slate-600">{row.transaction_count}</td>
                          <td className="py-3.5 px-4 text-right text-emerald-600 font-medium">
                            {formatCurrency(row.total_income)}
                          </td>
                          <td className="py-3.5 px-4 text-right text-rose-600 font-medium">
                            {formatCurrency(row.total_expense)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                            {formatCurrency(row.total_volume)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 6: Custom Date Range Report */}
          {activeTab === 'custom-date' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Range Income</p>
                  <p className="text-xl font-bold text-emerald-600 mt-1">
                    {formatCurrency(customData.summary?.total_income)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Range Expenses</p>
                  <p className="text-xl font-bold text-rose-600 mt-1">
                    {formatCurrency(customData.summary?.total_expense)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">Range Net Balance</p>
                  <p className="text-xl font-bold text-indigo-600 mt-1">
                    {formatCurrency(customData.summary?.net_balance)}
                  </p>
                </div>
              </div>

              {customData.transactions.length === 0 ? (
                <EmptyState title="No transactions in selected date range" />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-4 font-semibold text-slate-600">Date</th>
                        <th className="py-3 px-4 font-semibold text-slate-600">Category</th>
                        <th className="py-3 px-4 font-semibold text-slate-600">Payment Method</th>
                        <th className="py-3 px-4 font-semibold text-slate-600">Description</th>
                        <th className="py-3 px-4 font-semibold text-slate-600 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customData.transactions.map((tx) => (
                        <tr key={tx.transaction_id}>
                          <td className="py-3 px-4 whitespace-nowrap">{formatDate(tx.transaction_date)}</td>
                          <td className="py-3 px-4 font-medium">{tx.category_name}</td>
                          <td className="py-3 px-4 text-slate-600">{tx.method_name}</td>
                          <td className="py-3 px-4 text-slate-600">{tx.description || '—'}</td>
                          <td
                            className={`py-3 px-4 text-right font-semibold ${
                              tx.category_type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {tx.category_type === 'INCOME' ? '+' : '-'}
                            {formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
