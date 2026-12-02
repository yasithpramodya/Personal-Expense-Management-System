import TransactionManager from '../components/TransactionManager';

export default function ExpensesPage() {
  return (
    <TransactionManager
      fixedType="EXPENSE"
      heading="Expense Management"
      subheading="Track daily expenses, filter by category or payment method, and control spending."
      addButtonLabel="Add Expense"
    />
  );
}
