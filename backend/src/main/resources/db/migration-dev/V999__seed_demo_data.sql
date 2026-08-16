-- Demo seed data - only for dev profile
-- Passwords are BCrypt hash placeholder; DevDataSeeder fixes them on startup

-- Staff user
INSERT INTO users (id, email, password_hash, role, created_at, updated_at)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'staff@corebank.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'STAFF',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z'
) ON CONFLICT DO NOTHING;

-- Approved customer user
INSERT INTO users (id, email, password_hash, role, created_at, updated_at)
VALUES (
    'b0000000-0000-0000-0000-000000000002',
    'customer@corebank.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'CUSTOMER',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z'
) ON CONFLICT DO NOTHING;

-- Pending customer user
INSERT INTO users (id, email, password_hash, role, created_at, updated_at)
VALUES (
    'c0000000-0000-0000-0000-000000000003',
    'pending@corebank.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'CUSTOMER',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z'
) ON CONFLICT DO NOTHING;

-- Approved customer record
INSERT INTO customers (id, user_id, first_name, last_name, identity_number, phone_number, monthly_income, kyc_status, kyc_reviewed_by, kyc_reviewed_at, created_at, updated_at)
VALUES (
    'd0000000-0000-0000-0000-000000000004',
    'b0000000-0000-0000-0000-000000000002',
    'Demo',
    'Customer',
    '12345678901',
    '05551234567',
    50000.00,
    'APPROVED',
    'a0000000-0000-0000-0000-000000000001',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z'
) ON CONFLICT DO NOTHING;

-- Pending customer record
INSERT INTO customers (id, user_id, first_name, last_name, identity_number, phone_number, monthly_income, kyc_status, created_at, updated_at)
VALUES (
    'e0000000-0000-0000-0000-000000000005',
    'c0000000-0000-0000-0000-000000000003',
    'Pending',
    'Customer',
    '98765432109',
    '05559876543',
    30000.00,
    'PENDING_KYC',
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z'
) ON CONFLICT DO NOTHING;

-- Active account for approved customer
INSERT INTO accounts (id, customer_id, iban, balance, currency, is_active, created_at, updated_at)
VALUES (
    'f0000000-0000-0000-0000-000000000006',
    'd0000000-0000-0000-0000-000000000004',
    'TR000000000000000000000001',
    5000.00,
    'TRY',
    true,
    '2026-01-01T00:00:00Z',
    '2026-01-01T00:00:00Z'
) ON CONFLICT DO NOTHING;
