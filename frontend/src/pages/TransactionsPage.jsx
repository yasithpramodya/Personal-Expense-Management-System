import TransactionManager from '../components/TransactionManager';

export default function TransactionsPage() {
  return (
    <TransactionManager
      fixedType={null}
      heading="All Transactions"
      subheading="View, search, filter, and manage all income and expense records."
      addButtonLabel="Add Transaction"
    />
  );
}
