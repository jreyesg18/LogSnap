-- ============================================================
-- LogSnap — Database Schema
-- Run this file against your PostgreSQL database to initialize
-- Usage: psql -d your_database -f database.sql
-- ============================================================

-- Users: stores registered LogSnap accounts
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- Products: each user can own multiple products/projects
CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        VARCHAR(255) NOT NULL,
  slug        VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_user_id ON products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_slug    ON products(slug);

-- Changelog entries: individual changelog posts per product
CREATE TABLE IF NOT EXISTS changelog_entries (
  id           SERIAL PRIMARY KEY,
  product_id   INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title        VARCHAR(255) NOT NULL,
  version      VARCHAR(50),
  content      TEXT NOT NULL,
  category     VARCHAR(50) NOT NULL DEFAULT 'new'
                 CHECK (category IN ('new', 'improved', 'fixed', 'deprecated')),
  published_at DATE DEFAULT CURRENT_DATE,
  created_at   TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_entries_product_id ON changelog_entries(product_id);

-- Subscribers: email addresses that opted into changelog notifications
CREATE TABLE IF NOT EXISTS subscribers (
  id         SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  email      VARCHAR(255) NOT NULL,
  confirmed  BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(product_id, email)
);

CREATE INDEX IF NOT EXISTS idx_subscribers_product_id ON subscribers(product_id);
