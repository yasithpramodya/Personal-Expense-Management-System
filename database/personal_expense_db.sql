-- ============================================================================
-- Personal Expense Management System - Database Schema & Seed Data
-- Module: ICT 2308 – Database Systems (Individual Mini Project)
-- University: Rajarata University of Sri Lanka (Faculty of Technology - BICT)
-- Database Engine: MySQL 8.0+ (InnoDB, utf8mb4)
-- Normalization: 1NF, 2NF, 3NF Compliant
-- ============================================================================

CREATE DATABASE IF NOT EXISTS personal_expense_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE personal_expense_db;

-- Drop tables in reverse dependency order for clean re-execution
DROP TABLE IF EXISTS Budgets;
DROP TABLE IF EXISTS Transactions;
DROP TABLE IF EXISTS Payment_Methods;
DROP TABLE IF EXISTS Categories;
DROP TABLE IF EXISTS Users;

-- ============================================================================
-- TABLE 1: Users
-- Stores registered user accounts and bcrypt-hashed credentials.
-- ============================================================================
CREATE TABLE Users (
  user_id INT NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT pk_users PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_fullname_not_empty CHECK (CHAR_LENGTH(TRIM(full_name)) > 0),
  CONSTRAINT chk_users_email_not_empty CHECK (CHAR_LENGTH(TRIM(email)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE 2: Categories
-- Stores user-specific INCOME and EXPENSE categories.
-- Composite unique key (user_id, category_id) enables ownership-consistent FKs.
-- ============================================================================
CREATE TABLE Categories (
  category_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  category_name VARCHAR(100) NOT NULL,
  category_type ENUM('INCOME', 'EXPENSE') NOT NULL,

  CONSTRAINT pk_categories PRIMARY KEY (category_id),
  CONSTRAINT uq_categories_user_name_type UNIQUE (user_id, category_name, category_type),
  CONSTRAINT uq_categories_user_cat UNIQUE (user_id, category_id),
  CONSTRAINT chk_categories_name_not_empty CHECK (CHAR_LENGTH(TRIM(category_name)) > 0),
  CONSTRAINT fk_categories_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_categories_user_type ON Categories (user_id, category_type);

-- ============================================================================
-- TABLE 3: Payment_Methods
-- Stores user-specific payment methods (e.g., Cash, Bank Transfer, Cards).
-- Composite unique key (user_id, payment_method_id) enables ownership-consistent FKs.
-- ============================================================================
CREATE TABLE Payment_Methods (
  payment_method_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  method_name VARCHAR(50) NOT NULL,

  CONSTRAINT pk_payment_methods PRIMARY KEY (payment_method_id),
  CONSTRAINT uq_payment_methods_user_name UNIQUE (user_id, method_name),
  CONSTRAINT uq_payment_methods_user_pm UNIQUE (user_id, payment_method_id),
  CONSTRAINT chk_payment_methods_name_not_empty CHECK (CHAR_LENGTH(TRIM(method_name)) > 0),
  CONSTRAINT fk_payment_methods_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_payment_methods_user ON Payment_Methods (user_id);

-- ============================================================================
-- TABLE 4: Transactions
-- Stores both income and expense records. Transaction type is determined
-- via the associated Categories.category_type (avoiding transitive redundancy).
-- Composite FKs guarantee that category_id and payment_method_id belong
-- to the exact same user_id as the transaction.
-- ============================================================================
CREATE TABLE Transactions (
  transaction_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  category_id INT NOT NULL,
  payment_method_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  transaction_date DATE NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT pk_transactions PRIMARY KEY (transaction_id),
  CONSTRAINT chk_transactions_amount_positive CHECK (amount > 0),
  CONSTRAINT fk_transactions_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_transactions_user_category
    FOREIGN KEY (user_id, category_id) REFERENCES Categories(user_id, category_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_transactions_user_payment_method
    FOREIGN KEY (user_id, payment_method_id) REFERENCES Payment_Methods(user_id, payment_method_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_transactions_user_date ON Transactions (user_id, transaction_date);
CREATE INDEX idx_transactions_user_category ON Transactions (user_id, category_id);
CREATE INDEX idx_transactions_user_pm ON Transactions (user_id, payment_method_id);

-- ============================================================================
-- TABLE 5: Budgets
-- Stores monthly spending limits per user and EXPENSE category.
-- budget_month is normalized to the 1st day of the month (YYYY-MM-01).
-- ============================================================================
CREATE TABLE Budgets (
  budget_id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  category_id INT NOT NULL,
  budget_month DATE NOT NULL,
  budget_amount DECIMAL(10,2) NOT NULL,

  CONSTRAINT pk_budgets PRIMARY KEY (budget_id),
  CONSTRAINT chk_budgets_amount_positive CHECK (budget_amount > 0),
  CONSTRAINT chk_budgets_month_first_day CHECK (DAY(budget_month) = 1),
  CONSTRAINT uq_budgets_user_cat_month UNIQUE (user_id, category_id, budget_month),
  CONSTRAINT fk_budgets_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_budgets_user_category
    FOREIGN KEY (user_id, category_id) REFERENCES Categories(user_id, category_id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_budgets_user_month ON Budgets (user_id, budget_month);

-- ============================================================================
-- TRIGGERS: Enforce that Budgets can only reference EXPENSE categories
-- ============================================================================
DELIMITER //

CREATE TRIGGER trg_budgets_expense_only_insert
BEFORE INSERT ON Budgets
FOR EACH ROW
BEGIN
  DECLARE v_cat_type VARCHAR(10);

  SELECT category_type INTO v_cat_type
  FROM Categories
  WHERE category_id = NEW.category_id AND user_id = NEW.user_id;

  IF v_cat_type IS NULL OR v_cat_type <> 'EXPENSE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Budgets can only be created for EXPENSE categories belonging to the same user.';
  END IF;
END //

CREATE TRIGGER trg_budgets_expense_only_update
BEFORE UPDATE ON Budgets
FOR EACH ROW
BEGIN
  DECLARE v_cat_type VARCHAR(10);

  SELECT category_type INTO v_cat_type
  FROM Categories
  WHERE category_id = NEW.category_id AND user_id = NEW.user_id;

  IF v_cat_type IS NULL OR v_cat_type <> 'EXPENSE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Budgets can only reference EXPENSE categories belonging to the same user.';
  END IF;
END //

DELIMITER ;

-- ============================================================================
-- SAMPLE DATA FOR TESTING
-- Demo password for both users: Password123!
-- bcrypt hash generated with cost factor 10
-- ============================================================================

INSERT INTO Users (user_id, full_name, email, password_hash) VALUES
  (1, 'Kasun Perera', 'kasun@example.com', '$2a$10$8K1p/a0dL1LXMw0/7f1zUuQZ9yQ8r7zJ1p6vL5wN3xK8yR2mT4eW6'),
  (2, 'Nimali Silva', 'nimali@example.com', '$2a$10$8K1p/a0dL1LXMw0/7f1zUuQZ9yQ8r7zJ1p6vL5wN3xK8yR2mT4eW6');

-- Categories for User 1 (Kasun Perera)
INSERT INTO Categories (category_id, user_id, category_name, category_type) VALUES
  -- Income Categories (1-5)
  (1, 1, 'Salary', 'INCOME'),
  (2, 1, 'Freelancing', 'INCOME'),
  (3, 1, 'Business', 'INCOME'),
  (4, 1, 'Investments', 'INCOME'),
  (5, 1, 'Other Income', 'INCOME'),
  -- Expense Categories (6-14)
  (6, 1, 'Food', 'EXPENSE'),
  (7, 1, 'Transport', 'EXPENSE'),
  (8, 1, 'Education', 'EXPENSE'),
  (9, 1, 'Shopping', 'EXPENSE'),
  (10, 1, 'Bills', 'EXPENSE'),
  (11, 1, 'Entertainment', 'EXPENSE'),
  (12, 1, 'Healthcare', 'EXPENSE'),
  (13, 1, 'Rent', 'EXPENSE'),
  (14, 1, 'Other Expenses', 'EXPENSE'),
  -- Categories for User 2 (Nimali Silva) for multi-user isolation testing
  (15, 2, 'Salary', 'INCOME'),
  (16, 2, 'Food', 'EXPENSE'),
  (17, 2, 'Transport', 'EXPENSE');

-- Payment Methods for User 1 & User 2
INSERT INTO Payment_Methods (payment_method_id, user_id, method_name) VALUES
  (1, 1, 'Cash'),
  (2, 1, 'Bank Transfer'),
  (3, 1, 'Debit Card'),
  (4, 1, 'Credit Card'),
  (5, 1, 'Mobile Payment'),
  (6, 2, 'Cash'),
  (7, 2, 'Debit Card');

-- Sample Transactions across October, November, and December 2026
INSERT INTO Transactions (user_id, category_id, payment_method_id, amount, transaction_date, description) VALUES
  -- User 1: October 2026
  (1, 1, 2, 125000.00, '2026-10-01', 'October monthly salary'),
  (1, 13, 2, 35000.00, '2026-10-02', 'Apartment rent for October'),
  (1, 6, 1, 14500.00, '2026-10-08', 'Groceries and meals'),
  (1, 7, 3, 6200.00, '2026-10-12', 'Fuel and bus passes'),
  (1, 10, 5, 8400.00, '2026-10-18', 'Electricity and internet bills'),
  (1, 2, 2, 28000.00, '2026-10-24', 'Web design freelance project'),

  -- User 1: November 2026
  (1, 1, 2, 125000.00, '2026-11-01', 'November monthly salary'),
  (1, 13, 2, 35000.00, '2026-11-02', 'Apartment rent for November'),
  (1, 6, 3, 16800.00, '2026-11-07', 'Supermarket groceries'),
  (1, 8, 4, 12000.00, '2026-11-10', 'Online database course & books'),
  (1, 7, 1, 5500.00, '2026-11-15', 'Daily commute and taxi'),
  (1, 10, 5, 7900.00, '2026-11-20', 'Water, electricity & mobile bill'),
  (1, 11, 4, 4800.00, '2026-11-25', 'Movie tickets and dinner'),
  (1, 4, 2, 15000.00, '2026-11-28', 'Fixed deposit interest'),

  -- User 1: December 2026 (Current Month)
  (1, 1, 2, 130000.00, '2026-12-01', 'December monthly salary'),
  (1, 2, 2, 35000.00, '2026-12-02', 'React & MySQL consulting'),
  (1, 13, 2, 35000.00, '2026-12-01', 'Apartment rent for December'),
  (1, 6, 3, 12400.00, '2026-12-01', 'Weekly groceries and snacks'),
  (1, 7, 1, 4200.00, '2026-12-02', 'Fuel top-up'),
  (1, 10, 5, 8600.00, '2026-12-02', 'Fiber internet & electricity'),
  (1, 9, 4, 15500.00, '2026-12-02', 'Winter clothing shopping'),
  (1, 12, 3, 3500.00, '2026-12-02', 'Pharmacy & checkup'),

  -- User 2: December 2026
  (2, 15, 7, 95000.00, '2026-12-01', 'December salary'),
  (2, 16, 6, 8500.00, '2026-12-02', 'Groceries'),
  (2, 17, 6, 3200.00, '2026-12-02', 'Bus fare');

-- Sample Monthly Budgets (December 2026 & November 2026)
INSERT INTO Budgets (user_id, category_id, budget_month, budget_amount) VALUES
  -- User 1: December 2026
  (1, 6, '2026-12-01', 20000.00),   -- Food (62% used)
  (1, 7, '2026-12-01', 8000.00),    -- Transport (52.5% used)
  (1, 9, '2026-12-01', 15000.00),   -- Shopping (103.3% used - exceeded warning!)
  (1, 10, '2026-12-01', 10000.00),  -- Bills (86% used - approaching warning!)
  (1, 13, '2026-12-01', 35000.00),  -- Rent (100% used)
  -- User 1: November 2026
  (1, 6, '2026-11-01', 18000.00),
  (1, 10, '2026-11-01', 9000.00),
  -- User 2: December 2026
  (2, 16, '2026-12-01', 15000.00);
