-- MedShare database schema (MySQL 8+ / MariaDB 10.6+)
-- Safe to run repeatedly: every object uses IF NOT EXISTS.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120)  NOT NULL,
  email         VARCHAR(180)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  role          ENUM('donor','patient','volunteer','ngo','admin') NOT NULL DEFAULT 'donor',
  phone         VARCHAR(24)   DEFAULT NULL,
  city          VARCHAR(80)   DEFAULT NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Medicines / inventory
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS destinations (
  id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS medicines (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code            VARCHAR(16)   NOT NULL UNIQUE,
  name            VARCHAR(120)  NOT NULL,
  generic         VARCHAR(160)  DEFAULT NULL,
  strength        VARCHAR(60)   DEFAULT NULL,
  form            VARCHAR(60)   DEFAULT NULL,
  category        VARCHAR(60)   DEFAULT NULL,
  quantity        INT UNSIGNED  NOT NULL DEFAULT 0,
  batch           VARCHAR(40)   DEFAULT NULL,
  manufactured_on DATE          DEFAULT NULL,
  expiry          DATE          NOT NULL,
  donor           VARCHAR(120)  DEFAULT NULL,
  donor_type      VARCHAR(40)   DEFAULT NULL,
  location        VARCHAR(80)   DEFAULT NULL,
  status          ENUM('available','reserved','depleted') NOT NULL DEFAULT 'available',
  condition_note  VARCHAR(200)  DEFAULT NULL,
  description     TEXT,
  added_on        DATE          NOT NULL,
  created_by      INT UNSIGNED  DEFAULT NULL,
  CONSTRAINT fk_medicines_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_medicines_expiry (expiry),
  INDEX idx_medicines_status (status),
  INDEX idx_medicines_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS medicine_destinations (
  medicine_id    INT UNSIGNED NOT NULL,
  destination_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (medicine_id, destination_id),
  CONSTRAINT fk_md_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE,
  CONSTRAINT fk_md_destination FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Medicine requests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medicine_requests (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(16)   NOT NULL UNIQUE,
  user_id       INT UNSIGNED  DEFAULT NULL,
  medicine_id   INT UNSIGNED  DEFAULT NULL,
  medicine_name VARCHAR(160)  NOT NULL,
  quantity      INT UNSIGNED  NOT NULL DEFAULT 1,
  patient_name  VARCHAR(120)  NOT NULL,
  phone         VARCHAR(24)   DEFAULT NULL,
  city          VARCHAR(80)   DEFAULT NULL,
  urgency       ENUM('Standard','Urgent') NOT NULL DEFAULT 'Standard',
  status        ENUM('Under review','Priority review','Approved','Reserved','Delivered','Cancelled')
                NOT NULL DEFAULT 'Under review',
  mode          VARCHAR(40)   NOT NULL DEFAULT 'Pickup point',
  note          TEXT,
  created       DATE          NOT NULL,
  CONSTRAINT fk_req_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_req_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL,
  INDEX idx_req_user (user_id),
  INDEX idx_req_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Volunteers
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS volunteers (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code         VARCHAR(16)  NOT NULL UNIQUE,
  user_id      INT UNSIGNED DEFAULT NULL,
  name         VARCHAR(120) NOT NULL,
  role         VARCHAR(60)  NOT NULL,
  city         VARCHAR(80)  DEFAULT NULL,
  availability VARCHAR(60)  DEFAULT NULL,
  hours        INT UNSIGNED NOT NULL DEFAULT 0,
  phone        VARCHAR(24)  DEFAULT NULL,
  email        VARCHAR(180) DEFAULT NULL,
  skills       TEXT,
  joined       DATE         NOT NULL,
  CONSTRAINT fk_vol_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_vol_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Patient records (consent-first)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patients (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(16)  NOT NULL UNIQUE,
  user_id     INT UNSIGNED DEFAULT NULL,
  name        VARCHAR(120) NOT NULL,
  age         INT UNSIGNED NOT NULL DEFAULT 0,
  gender      VARCHAR(12)  NOT NULL DEFAULT 'Female',
  phone       VARCHAR(24)  DEFAULT NULL,
  city        VARCHAR(80)  DEFAULT NULL,
  `condition` VARCHAR(120) DEFAULT NULL,
  medicines   VARCHAR(300) DEFAULT NULL,
  adherence   INT UNSIGNED NOT NULL DEFAULT 0,
  last_visit  DATE         DEFAULT NULL,
  next_refill DATE         DEFAULT NULL,
  volunteer_id INT UNSIGNED DEFAULT NULL,
  notes       TEXT,
  status      ENUM('stable','attention') NOT NULL DEFAULT 'stable',
  consent     TINYINT(1)   NOT NULL DEFAULT 1,
  created     DATE         NOT NULL,
  CONSTRAINT fk_patient_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_patient_volunteer FOREIGN KEY (volunteer_id) REFERENCES volunteers(id) ON DELETE SET NULL,
  INDEX idx_patient_user (user_id),
  INDEX idx_patient_refill (next_refill)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Consultations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consultations (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code         VARCHAR(16)  NOT NULL UNIQUE,
  user_id      INT UNSIGNED DEFAULT NULL,
  doctor       VARCHAR(120) NOT NULL,
  specialty    VARCHAR(80)  DEFAULT NULL,
  patient_name VARCHAR(120) NOT NULL,
  phone        VARCHAR(24)  DEFAULT NULL,
  `date`       DATE         NOT NULL,
  slot         VARCHAR(12)  NOT NULL,
  mode         ENUM('Video call','Phone call','In person') NOT NULL DEFAULT 'Video call',
  concern      TEXT,
  status       ENUM('Confirmed','Completed','Cancelled') NOT NULL DEFAULT 'Confirmed',
  created      DATE         NOT NULL,
  CONSTRAINT fk_consult_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_consult_user (user_id),
  INDEX idx_consult_date (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Rewards
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reward_accounts (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL UNIQUE,
  points     INT UNSIGNED NOT NULL DEFAULT 0,
  lifetime   INT UNSIGNED NOT NULL DEFAULT 0,
  redeemed   INT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reward_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(220) DEFAULT NULL,
  cost        INT UNSIGNED NOT NULL,
  category    VARCHAR(60)  DEFAULT NULL,
  emoji       VARCHAR(8)   NOT NULL DEFAULT '🎁',
  art_class   VARCHAR(12)  DEFAULT NULL,
  active      TINYINT(1)   NOT NULL DEFAULT 1,
  stock       INT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_reward_cost (cost)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ledger_entries (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id INT UNSIGNED NOT NULL,
  label      VARCHAR(120) NOT NULL,
  note       VARCHAR(220) DEFAULT NULL,
  points     INT          NOT NULL,
  `date`     DATE         NOT NULL,
  type       ENUM('earn','spend') NOT NULL DEFAULT 'earn',
  CONSTRAINT fk_ledger_account FOREIGN KEY (account_id) REFERENCES reward_accounts(id) ON DELETE CASCADE,
  INDEX idx_ledger_account (account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS badges (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(60)  NOT NULL UNIQUE,
  description VARCHAR(180) DEFAULT NULL,
  emoji       VARCHAR(8)   DEFAULT '🏅'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS account_badges (
  account_id INT UNSIGNED NOT NULL,
  badge_id   INT UNSIGNED NOT NULL,
  earned_on  DATE         NOT NULL,
  PRIMARY KEY (account_id, badge_id),
  CONSTRAINT fk_ab_account FOREIGN KEY (account_id) REFERENCES reward_accounts(id) ON DELETE CASCADE,
  CONSTRAINT fk_ab_badge FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
