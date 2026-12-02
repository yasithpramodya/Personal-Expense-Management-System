import { Edit2, Trash2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function TransactionTable({
  transactions = [],
  onEdit,
  onDelete,
  showActions = true,
  showTypeBadge = true,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70">
              <th className="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Date
              </th>
              <th className="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Category
              </th>
              <th className="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Payment Method
              </th>
              <th className="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </th>
              <th className="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">
                Amount
              </th>
              {showActions && (
                <th className="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {transactions.map((tx) => {
              const isIncome = tx.category_type === 'INCOME';
              return (
                <tr key={tx.transaction_id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 font-medium">
                    {formatDate(tx.transaction_date)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {showTypeBadge && (
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                            isIncome
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-rose-50 text-rose-600'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                      )}
                      <span className="font-medium text-slate-900">{tx.category_name}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700">
                      {tx.method_name}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                    {tx.description || <span className="text-slate-400 italic">No description</span>}
                  </td>
                  <td
                    className={`py-3.5 px-4 whitespace-nowrap text-right font-semibold ${
                      isIncome ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>
                  {showActions && (
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onEdit(tx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(tx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
