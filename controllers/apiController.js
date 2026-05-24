const Product        = require('../models/Product');
const ChangelogEntry = require('../models/ChangelogEntry');

// ── GET /api/widget/:slug ─────────────────────────────────────────────────────
exports.getWidgetData = async (req, res) => {
  const { slug } = req.params;
  try {
    const product = await Product.findBySlug(slug);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const entries = await ChangelogEntry.findRecentByProductId(product.id, 5);

    res.json({
      product: product.name,
      slug:    product.slug,
      entries: entries.map((e) => ({
        id:           e.id,
        title:        e.title,
        version:      e.version,
        category:     e.category,
        published_at: e.published_at,
      })),
    });
  } catch (err) {
    console.error('[api] widget error:', err);
    res.status(500).json({ error: 'Failed to load data' });
  }
};
