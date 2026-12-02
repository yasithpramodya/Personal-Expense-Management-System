# System Testing Report

**Project:** Personal Expense Management System  
**Module:** ICT 2308 – Database Systems

---

## Test Cases Matrix

| Test ID | Module | Test Scenario | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **TC-01** | Authentication | Register a new user with valid details | `201 Created`, user saved with bcrypt hash, default categories & payment methods seeded atomically |
| **TC-02** | Authentication | Register with an existing email address | `409 Conflict`, duplicate email error returned |
| **TC-03** | Authentication | Login with valid credentials | `200 OK`, JWT returned, `password_hash` excluded from response |
| **TC-04** | Security | Access `/api/dashboard/summary` without JWT | `401 Unauthorized` |
| **TC-05** | Security | User A attempts `GET /api/transactions/:id` belonging to User B | `404 Not Found` (cross-user access blocked) |
| **TC-06** | Income | Add income with positive amount and `INCOME` category | `201 Created`, appears in Income table and increases Total Income & Balance |
| **TC-07** | Expense | Add expense with negative or zero amount | `400 Bad Request` (validation & MySQL `CHECK (amount > 0)`) |
| **TC-08** | Transactions | Edit and delete an existing transaction | `200 OK`, dashboard totals recalculate automatically |
| **TC-09** | Categories | Delete a category referenced by existing transactions | `409 Conflict`, deletion blocked safely |
| **TC-10** | Payment Methods | Create, rename, and delete an unused payment method | `201`, `200`, `200` respectively |
| **TC-11** | Budgets | Create a budget using an `INCOME` category | `400 Bad Request` (blocked by API and MySQL trigger) |
| **TC-12** | Budgets | Create a duplicate budget for same user, category, and month | `409 Conflict` (`uq_budgets_user_cat_month`) |
| **TC-13** | Budgets | Spend >= 80% and >= 100% of a monthly budget | UI displays "Approaching Limit" (amber) and "Budget Exceeded!" (red) warnings |
| **TC-14** | Reports | Generate Monthly, Category, Payment Method, and Custom Date reports and export CSV | Accurate aggregated totals and valid `.csv` download |
