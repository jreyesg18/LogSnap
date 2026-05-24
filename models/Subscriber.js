const db = require('./db');

const Subscriber = {
  async findByProductId(productId) {
    const { rows } = await db.query(
      `SELECT * FROM subscribers
       WHERE product_id = $1
       ORDER BY created_at DESC`,
      [productId]
    );
    return rows;
  },

  /**
   * Inserts a subscriber; silently ignores duplicate (product_id, email) pairs.
   * Returns the row if inserted, or null if already existed.
   */
  async create({ productId, email }) {
    const { rows } = await db.query(
      `INSERT INTO subscribers (product_id, email)
       VALUES ($1, $2)
       ON CONFLICT (product_id, email) DO NOTHING
       RETURNING *`,
      [productId, email.toLowerCase().trim()]
    );
    return rows[0] || null;
  },

  async deleteByEmailAndProductId(email, productId) {
    await db.query(
      'DELETE FROM subscribers WHERE email = $1 AND product_id = $2',
      [email.toLowerCase().trim(), productId]
    );
  },

  async delete(id) {
    await db.query('DELETE FROM subscribers WHERE id = $1', [id]);
  },
};

module.exports = Subscriber;
