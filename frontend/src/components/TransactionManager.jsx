import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, FilterX } from 'lucide-react';
import { transactionsAPI, categoriesAPI, paymentMethodsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import TransactionTable from './TransactionTable';
import TransactionModal from './TransactionModal';
import ConfirmDialog from './ConfirmDialog';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';
import { formatCurrency } from '../utils/formatters';

/**
 * Shared manager for All Transactions, Income, and Expense pages.
 * fixedType: null (all), 'INCOME', or 'EXPENSE'
 */
export default function TransactionManager({
  fixedType = null,
  heading,
  subheading,
  addButtonLabel,
}) {
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(fixedType || '');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal & Delete states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMetadata = useCallback(async () => {
    const [catRes, pmRes] = await Promise.all([
      categoriesAPI.getAll(),
      paymentMethodsAPI.getAll(),
    ]);
    setCategories(catRes.data.data);
    setPaymentMethods(pmRes.data.data);
  }, []);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      const activeType = fixedType || typeFilter;
      if (activeType) params.type = activeType;
      if (categoryFilter) params.category_id = categoryFilter;
      if (paymentMethodFilter) params.payment_method_id = paymentMethodFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (search.trim()) params.search = search.trim();

      const res = await transactionsAPI.getAll(params);
      setTransactions(res.data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load transactions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [fixedType, typeFilter, categoryFilter, paymentMethodFilter, startDate, endDate, search, showToast]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTx) {
        await transactionsAPI.update(editingTx.transaction_id, payload);
        showToast('Record updated successfully.');
      } else {
        await transactionsAPI.create(payload);
        showToast('Record added successfully.');
      }
      setModalOpen(false);
      setEditingTx(null);
      loadTransactions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save record.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await transactionsAPI.remove(deleteTarget.transaction_id);
      showToast('Record deleted successfully.');
      setDeleteTarget(null);
      loadTransactions();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete record.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    if (!fixedType) setTypeFilter('');
    setCategoryFilter('');
    setPaymentMethodFilter('');
    setStartDate('');
    setEndDate('');
  };

  const visibleCategories = fixedType
    ? categories.filter((c) => c.category_type === fixedType)
    : categories;

  const totalAmount = transactions.reduce((sum, tx) => {
    if (fixedType) return sum + Number(tx.amount);
    return tx.category_type === 'INCOME' ? sum + Number(tx.amount) : sum - Number(tx.amount);
  }, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{heading}</h2>
          <p className="text-sm text-slate-500">{subheading}</p>
        </div>
        <button
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>{addButtonLabel}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, category..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {!fixedType && (
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
          )}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Categories</option>
            {visibleCategories.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.category_name}
              </option>
            ))}
          </select>

          <select
            value={paymentMethodFilter}
            onChange={(e) => setPaymentMethodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Payment Methods</option>
            {paymentMethods.map((pm) => (
              <option key={pm.payment_method_id} value={pm.payment_method_id}>
                {pm.method_name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="Start Date"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="End Date"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{transactions.length}</strong> records •{' '}
            {fixedType ? 'Total: ' : 'Net Total: '}
            <strong className="text-slate-900">{formatCurrency(totalAmount)}</strong>
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium"
          >
            <FilterX className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner />
      ) : transactions.length === 0 ? (
        <EmptyState
          title="No matching records"
          description="Try adjusting your filters or add a new record."
        />
      ) : (
        <TransactionTable
          transactions={transactions}
          showTypeBadge={!fixedType}
          onEdit={(tx) => {
            setEditingTx(tx);
            setModalOpen(true);
          }}
          onDelete={(tx) => setDeleteTarget(tx)}
        />
      )}

      {/* Add/Edit Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleSave}
        initialData={editingTx}
        categories={categories}
        paymentMethods={paymentMethods}
        fixedType={fixedType}
        submitting={submitting}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Transaction"
        message={`Are you sure you want to delete this ${deleteTarget?.category_name} transaction (${formatCurrency(deleteTarget?.amount)})?`}
      />
    </div>
  );
}
