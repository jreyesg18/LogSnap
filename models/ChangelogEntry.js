const db = require('./db');

const ChangelogEntry = {
  async findByProductId(productId) {
    const { rows } = await db.query(
      `SELECT * FROM changelog_entries
       WHERE product_id = $1
       ORDER BY published_at DESC, created_at DESC`,
      [productId]
    );
    return rows;
  },

  async findRecentByProductId(productId, limit = 5) {
    const { rows } = await db.query(
      `SELECT * FROM changelog_entries
       WHERE product_id = $1
       ORDER BY published_at DESC, created_at DESC
       LIMIT $2`,
      [productId, limit]
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await db.query(
      'SELECT * FROM changelog_entries WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  async findByIdAndProductId(id, productId) {
    const { rows } = await db.query(
      'SELECT * FROM changelog_entries WHERE id = $1 AND product_id = $2',
      [id, productId]
    );
    return rows[0] || null;
  },

  async create({ productId, title, version, content, category, publishedAt }) {
    const { rows } = await db.query(
      `INSERT INTO changelog_entries
         (product_id, title, version, content, category, published_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        productId,
        title,
        version || null,
        content,
        category,
        publishedAt || new Date().toISOString().split('T')[0],
      ]
    );
    return rows[0];
  },

  async update({ id, title, version, content, category, publishedAt }) {
    const { rows } = await db.query(
      `UPDATE changelog_entries
       SET title = $1, version = $2, content = $3,
           category = $4, published_at = $5
       WHERE id = $6
       RETURNING *`,
      [title, version || null, content, category, publishedAt, id]
    );
    return rows[0];
  },

  async delete(id) {
    await db.query('DELETE FROM changelog_entries WHERE id = $1', [id]);
  },
};

module.exports = ChangelogEntry;
