CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE TABLE customers (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    identity_number CHAR(11) NOT NULL,
    phone_number VARCHAR(20),
    monthly_income NUMERIC(15,2) NOT NULL,
    kyc_status VARCHAR(20) NOT NULL DEFAULT 'PENDING_KYC',
    kyc_reviewed_by UUID,
    kyc_reviewed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT uq_customers_user_id UNIQUE (user_id),
    CONSTRAINT uq_customers_identity_number UNIQUE (identity_number),
    CONSTRAINT fk_customers_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_customers_reviewer FOREIGN KEY (kyc_reviewed_by) REFERENCES users(id)
);

CREATE TABLE accounts (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL,
    iban VARCHAR(26) NOT NULL,
    balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(3) NOT NULL DEFAULT 'TRY',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT uq_accounts_iban UNIQUE (iban),
    CONSTRAINT fk_accounts_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE transfers (
    id UUID PRIMARY KEY,
    sender_account_id UUID NOT NULL,
    receiver_account_id UUID NOT NULL,
    receiver_iban VARCHAR(26) NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    description VARCHAR(255),
    status VARCHAR(20) NOT NULL,
    initiated_by_user_id UUID NOT NULL,
    idempotency_key UUID NOT NULL,
    request_fingerprint CHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_transfers_sender FOREIGN KEY (sender_account_id) REFERENCES accounts(id),
    CONSTRAINT fk_transfers_receiver FOREIGN KEY (receiver_account_id) REFERENCES accounts(id),
    CONSTRAINT fk_transfers_initiator FOREIGN KEY (initiated_by_user_id) REFERENCES users(id)
);

CREATE TABLE loan_applications (
    id UUID PRIMARY KEY,
    customer_id UUID NOT NULL,
    requested_amount NUMERIC(15,2) NOT NULL,
    term_months INTEGER NOT NULL,
    loan_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    ai_risk_score SMALLINT,
    ai_risk_level VARCHAR(10),
    ai_risk_summary TEXT,
    ai_recommendation VARCHAR(20),
    ai_attempt_count SMALLINT NOT NULL DEFAULT 0,
    ai_next_retry_at TIMESTAMP,
    ai_last_error TEXT,
    reviewed_by UUID,
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_loans_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
    CONSTRAINT fk_loans_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id)
);
