import { useState, useEffect } from 'react';
import Modal from './Modal';
import { getTodayISO } from '../utils/formatters';

/**
 * Reusable Add/Edit Modal for Income, Expense, or General Transactions.
 * If fixedType ('INCOME' | 'EXPENSE') is passed, locks category selection to that type.
 */
export default function TransactionModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  categories = [],
  paymentMethods = [],
  fixedType = null,
  submitting = false,
}) {
  const [txType, setTxType] = useState(fixedType || 'EXPENSE');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [transactionDate, setTransactionDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setTxType(fixedType || initialData.category_type || 'EXPENSE');
      setAmount(String(initialData.amount || ''));
      setCategoryId(String(initialData.category_id || ''));
      setPaymentMethodId(String(initialData.payment_method_id || ''));
      setTransactionDate(initialData.transaction_date || getTodayISO());
      setDescription(initialData.description || '');
    } else {
      const defaultType = fixedType || 'EXPENSE';
      setTxType(defaultType);
      setAmount('');
      const matchingCats = categories.filter((c) => c.category_type === defaultType);
      setCategoryId(matchingCats[0] ? String(matchingCats[0].category_id) : '');
      setPaymentMethodId(paymentMethods[0] ? String(paymentMethods[0].payment_method_id) : '');
      setTransactionDate(getTodayISO());
      setDescription('');
    }
  }, [isOpen, initialData, fixedType, categories, paymentMethods]);

  const filteredCategories = categories.filter((c) => c.category_type === txType);

  const handleTypeChange = (newType) => {
    setTxType(newType);
    const matching = categories.filter((c) => c.category_type === newType);
    setCategoryId(matching[0] ? String(matching[0].category_id) : '');
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError('');

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (!paymentMethodId) {
      setError('Please select a payment method.');
      return;
    }
    if (!transactionDate) {
      setError('Please select a valid date.');
      return;
    }

    onSubmit({
      amount: numAmount,
      category_id: Number(categoryId),
      payment_method_id: Number(paymentMethodId),
      transaction_date: transactionDate,
      description: description.trim() || null,
      expected_type: fixedType || txType,
    });
  };

  const titleLabel = initialData
    ? `Edit ${fixedType === 'INCOME' ? 'Income' : fixedType === 'EXPENSE' ? 'Expense' : 'Transaction'}`
    : `Add ${fixedType === 'INCOME' ? 'Income' : fixedType === 'EXPENSE' ? 'Expense' : 'Transaction'}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={titleLabel}>
      <form onSubmit={handleFormSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {!fixedType && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Transaction Type
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              {['EXPENSE', 'INCOME'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTypeChange(type)}
                  className={`py-2 text-sm font-semibold rounded-lg transition ${
                    txType === type
                      ? type === 'INCOME'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'INCOME' ? 'Income' : 'Expense'}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Amount (LKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            >
              <option value="">Select category</option>
              {filteredCategories.map((cat) => (
                <option key={cat.category_id} value={cat.category_id}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={paymentMethodId}
              onChange={(e) => setPaymentMethodId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            >
              <option value="">Select method</option>
              {paymentMethods.map((pm) => (
                <option key={pm.payment_method_id} value={pm.payment_method_id}>
                  {pm.method_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Description
          </label>
          <input
            type="text"
            maxLength={255}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional note about this transaction"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {submitting ? 'Saving...' : initialData ? 'Update' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
