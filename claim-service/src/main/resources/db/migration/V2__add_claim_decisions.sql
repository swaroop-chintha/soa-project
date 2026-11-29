-- Flyway Migration V2: Add Claim Decision Transparency Table
CREATE TABLE IF NOT EXISTS claim_decisions (
    id BIGSERIAL PRIMARY KEY,
    claim_id BIGINT NOT NULL,
    decision_status VARCHAR(30) NOT NULL,
    requested_amount NUMERIC(12, 2) NOT NULL,
    approved_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    rejected_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    reason_code VARCHAR(100) NOT NULL,
    customer_explanation TEXT NOT NULL,
    internal_admin_remarks TEXT,
    policy_reference VARCHAR(100),
    decision_made_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    decision_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_decisions_claim FOREIGN KEY (claim_id) REFERENCES claims(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_decisions_claim_id ON claim_decisions(claim_id);
CREATE INDEX IF NOT EXISTS idx_decisions_status ON claim_decisions(decision_status);
