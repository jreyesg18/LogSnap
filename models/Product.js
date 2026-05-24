const db      = require('./db');
const slugify = require('slugify');
const crypto  = require('crypto');

/** Generates a URL-safe slug like "my-cool-app-a1b2c3d4" */
const makeSlug = (name) => {
  const base   = slugify(name, { lower: true, strict: true });
  const suffix = crypto.randomBytes(4).toString('hex');
  return `${base}-${suffix}`;
};

const Product = {
  /** All products for a user with aggregated counts */
  async findByUserId(userId) {
    const { rows } = await db.query(
      `SELECT
         p.*,
         COUNT(DISTINCT e.id)::int AS entry_count,
         COUNT(DISTINCT s.id)::int AS subscriber_count
       FROM products p
       LEFT JOIN changelog_entries e ON e.product_id = p.id
       LEFT JOIN subscribers       s ON s.product_id = p.id
       WHERE p.user_id = $1
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [userId]
    );
    return rows;
  },

  async findBySlug(slug) {
    const { rows } = await db.query(
      'SELECT * FROM products WHERE slug = $1',
      [slug]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await db.query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  /** Ownership-safe lookup — used in dashboard to prevent IDOR */
  async findByIdAndUserId(id, userId) {
    const { rows } = await db.query(
      'SELECT * FROM products WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return rows[0] || null;
  },

  async create({ userId, name, description }) {
    const slug = makeSlug(name);
    const { rows } = await db.query(
      `INSERT INTO products (user_id, name, slug, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, name, slug, description || null]
    );
    return rows[0];
  },

  async update({ id, name, description }) {
    const { rows } = await db.query(
      `UPDATE products
       SET name = $1, description = $2
       WHERE id = $3
       RETURNING *`,
      [name, description || null, id]
    );
    return rows[0];
  },

  async delete(id) {
    await db.query('DELETE FROM products WHERE id = $1', [id]);
  },
};

module.exports = Product;
