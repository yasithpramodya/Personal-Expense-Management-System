import TransactionManager from '../components/TransactionManager';

export default function IncomePage() {
  return (
    <TransactionManager
      fixedType="INCOME"
      heading="Income Management"
      subheading="Record and track all your salary, freelancing, and investment income."
      addButtonLabel="Add Income"
    />
  );
}
