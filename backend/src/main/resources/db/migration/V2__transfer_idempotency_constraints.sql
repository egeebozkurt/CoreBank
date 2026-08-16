CREATE UNIQUE INDEX uq_transfers_initiator_idempotency
ON transfers (initiated_by_user_id, idempotency_key);

CREATE UNIQUE INDEX uq_active_loan_per_customer
ON loan_applications (customer_id)
WHERE loan_status IN ('PENDING', 'AI_REVIEWED');

CREATE UNIQUE INDEX uq_active_account_per_customer
ON accounts (customer_id)
WHERE is_active = true;
