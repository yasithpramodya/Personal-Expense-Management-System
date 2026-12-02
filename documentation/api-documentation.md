# REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication:** Protected routes require `Authorization: Bearer <JWT_TOKEN>` header.

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user and seed default categories & payment methods |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT token |
| `GET` | `/api/auth/profile` | Protected | Get authenticated user's profile (excludes `password_hash`) |
| `PUT` | `/api/auth/profile` | Protected | Update authenticated user's `full_name` |
| `PUT` | `/api/auth/password` | Protected | Change authenticated user's password |

---

## 2. Categories (`/api/categories`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Protected | List user's categories (`?type=INCOME\|EXPENSE`, `?search=`) |
| `POST` | `/api/categories` | Protected | Create a new category (`category_name`, `category_type`) |
| `PUT` | `/api/categories/:id` | Protected | Update an existing category owned by user |
| `DELETE` | `/api/categories/:id` | Protected | Delete unused category (returns `409` if referenced) |

---

## 3. Payment Methods (`/api/payment-methods`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payment-methods` | Protected | List user's payment methods (`?search=`) |
| `POST` | `/api/payment-methods` | Protected | Create a payment method (`method_name`) |
| `PUT` | `/api/payment-methods/:id` | Protected | Update payment method owned by user |
| `DELETE` | `/api/payment-methods/:id` | Protected | Delete unused payment method (`409` if referenced) |

---

## 4. Transactions (`/api/transactions`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transactions` | Protected | List transactions with filters (`type`, `category_id`, `payment_method_id`, `start_date`, `end_date`, `search`, `limit`) |
| `GET` | `/api/transactions/:id` | Protected | Get single transaction owned by user |
| `POST` | `/api/transactions` | Protected | Record income or expense (`amount > 0`, `category_id`, `payment_method_id`, `transaction_date`, `description`) |
| `PUT` | `/api/transactions/:id` | Protected | Update transaction owned by user |
| `DELETE` | `/api/transactions/:id` | Protected | Delete transaction owned by user |

---

## 5. Budgets (`/api/budgets`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/budgets` | Protected | List monthly budgets with `amount_spent`, `remaining_amount`, `usage_percentage`, and `status` (`?month=YYYY-MM`) |
| `POST` | `/api/budgets` | Protected | Create monthly budget (`category_id` must be `EXPENSE`, `budget_month`, `budget_amount > 0`) |
| `PUT` | `/api/budgets/:id` | Protected | Update monthly budget owned by user |
| `DELETE` | `/api/budgets/:id` | Protected | Delete monthly budget owned by user |

---

## 6. Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | Protected | Returns `total_balance`, `total_income`, `total_expenses`, `monthly_budget`, `recent_transactions`, and `budget_progress` |
| `GET` | `/api/dashboard/monthly-summary` | Protected | Returns monthly income vs expenses grouped by `YYYY-MM` |
| `GET` | `/api/dashboard/category-expenses` | Protected | Returns category-wise expense breakdown (`?month=YYYY-MM`) |

---

## 7. Reports (`/api/reports`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reports/monthly` | Protected | Monthly income, expense, and net balance (`?year=YYYY`) |
| `GET` | `/api/reports/category` | Protected | Category breakdown (`?year=YYYY&month=1..12&type=EXPENSE\|INCOME`) |
| `GET` | `/api/reports/payment-method` | Protected | Payment method inflow/outflow summary (`?year=&month=&start_date=&end_date=`) |
| `GET` | `/api/reports/custom-date` | Protected | Custom date range transactions & summary (`?start_date=&end_date=&category_id=&type=`) |
