import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, PiggyBank, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { budgetsAPI, categoriesAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatMonth, getCurrentMonthISO } from '../utils/formatters';

export default function BudgetsPage() {
  const { showToast } = useToast();
  const [budgets, setBudgets] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthISO());
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [categoryId, setCategoryId] = useState('');
  const [budgetMonth, setBudgetMonth] = useState(getCurrentMonthISO());
  const [budgetAmount, setBudgetAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadExpenseCategories = useCallback(async () => {
    const res = await categoriesAPI.getAll({ type: 'EXPENSE' });
    setExpenseCategories(res.data.data);
  }, []);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const params = selectedMonth ? { month: selectedMonth } : {};
      const res = await budgetsAPI.getAll(params);
      setBudgets(res.data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load budgets.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, showToast]);

  useEffect(() => {
    loadExpenseCategories();
  }, [loadExpenseCategories]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const openAddModal = () => {
    setEditingBudget(null);
    setCategoryId(expenseCategories[0] ? String(expenseCategories[0].category_id) : '');
    setBudgetMonth(selectedMonth || getCurrentMonthISO());
    setBudgetAmount('');
    setModalOpen(true);
  };

  const openEditModal = (b) => {
    setEditingBudget(b);
    setCategoryId(String(b.category_id));
    setBudgetMonth(b.budget_month);
    setBudgetAmount(String(b.budget_amount));
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = Number(budgetAmount);
    if (!categoryId || !budgetMonth || !numAmount || numAmount <= 0) {
      showToast('Please select an expense category, month, and positive amount.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category_id: Number(categoryId),
        budget_month: budgetMonth,
        budget_amount: numAmount,
      };
      if (editingBudget) {
        await budgetsAPI.update(editingBudget.budget_id, payload);
        showToast('Budget updated successfully.');
      } else {
        await budgetsAPI.create(payload);
        showToast('Monthly budget created successfully.');
      }
      setModalOpen(false);
      loadBudgets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save budget.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await budgetsAPI.remove(deleteTarget.budget_id);
      showToast('Budget deleted successfully.');
      setDeleteTarget(null);
      loadBudgets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete budget.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totalBudgeted = budgets.reduce((s, b) => s + Number(b.budget_amount), 0);
  const totalSpent = budgets.reduce((s, b) => s + Number(b.amount_spent), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Monthly Budgets</h2>
          <p className="text-sm text-slate-500">
            Set spending limits for expense categories and monitor real-time usage.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Monthly Budget</span>
        </button>
      </div>

      {/* Month Filter & Overview */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-slate-700">Month:</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {selectedMonth && (
            <button
              onClick={() => setSelectedMonth('')}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Show All Months
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-slate-500">Total Budgeted: </span>
            <strong className="text-slate-900">{formatCurrency(totalBudgeted)}</strong>
          </div>
          <div>
            <span className="text-slate-500">Total Spent: </span>
            <strong className="text-rose-600">{formatCurrency(totalSpent)}</strong>
          </div>
        </div>
      </div>

      {/* Budget Cards */}
      {loading ? (
        <LoadingSpinner />
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No budgets found"
          description={
            selectedMonth
              ? `No monthly budgets set for ${formatMonth(selectedMonth)}.`
              : 'Create a monthly budget to track spending against your limits.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {budgets.map((b) => {
            const pct = Math.min(b.usage_percentage, 100);
            const isExceeded = b.status === 'exceeded';
            const isWarning = b.status === 'warning';
            const barColor = isExceeded
              ? 'bg-rose-500'
              : isWarning
              ? 'bg-amber-500'
              : 'bg-indigo-600';

            return (
              <div
                key={b.budget_id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      {formatMonth(b.budget_month)}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                      {b.category_name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(b)}
                      className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                      title="Edit Budget"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(b)}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Delete Budget"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-600">Usage: {b.usage_percentage}%</span>
                    {isExceeded ? (
                      <span className="inline-flex items-center gap-1 text-rose-600">
                        <AlertTriangle className="w-3.5 h-3.5" /> Budget Exceeded!
                      </span>
                    ) : isWarning ? (
                      <span className="inline-flex items-center gap-1 text-amber-600">
                        <AlertTriangle className="w-3.5 h-3.5" /> Approaching Limit
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <CheckCircle2 className="w-3.5 h-3.5" /> On Track
                      </span>
                    )}
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-3 pt-1 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">Budget</p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {formatCurrency(b.budget_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Spent</p>
                    <p className="font-bold text-rose-600 mt-0.5">
                      {formatCurrency(b.amount_spent)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Remaining</p>
                    <p
                      className={`font-bold mt-0.5 ${
                        b.remaining_amount < 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {formatCurrency(b.remaining_amount)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? 'Edit Monthly Budget' : 'Add Monthly Budget'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Expense Category <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            >
              <option value="">Select expense category</option>
              {expenseCategories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.category_name}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-400 mt-1">
              Only expense categories are eligible for monthly budgets.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Budget Month <span className="text-rose-500">*</span>
            </label>
            <input
              type="month"
              required
              value={budgetMonth}
              onChange={(e) => setBudgetMonth(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Budget Amount (LKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={budgetAmount}
              onChange={(e) => setBudgetAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingBudget ? 'Update' : 'Save Budget'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Budget"
        message={`Are you sure you want to delete the ${deleteTarget?.category_name} budget for ${formatMonth(deleteTarget?.budget_month)}?`}
      />
    </div>
  );
}
