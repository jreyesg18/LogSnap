const Product        = require('../models/Product');
const ChangelogEntry = require('../models/ChangelogEntry');
const Subscriber     = require('../models/Subscriber');

// ── GET /changelog/:slug ─────────────────────────────────────────────────────
exports.showChangelog = async (req, res) => {
  const { slug } = req.params;
  try {
    const product = await Product.findBySlug(slug);
    if (!product) {
      return res.status(404).render('error', {
        title:   '404',
        message: 'Changelog not found.',
        code:    404,
      });
    }

    const entries = await ChangelogEntry.findByProductId(product.id);

    res.render('public/changelog', {
      title:   `${product.name} Changelog`,
      product,
      entries,
      success: req.query.success || null,
      error:   req.query.error   || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).render('error', {
      title:   '500',
      message: 'Failed to load changelog.',
      code:    500,
    });
  }
};

// ── POST /changelog/:slug/subscribe ─────────────────────────────────────────
exports.subscribe = async (req, res) => {
  const { slug } = req.params;
  const { email } = req.body;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.redirect(`/changelog/${slug}?error=Please+enter+a+valid+email`);
  }

  try {
    const product = await Product.findBySlug(slug);
    if (!product) return res.redirect(`/changelog/${slug}?error=Product+not+found`);

    const inserted = await Subscriber.create({ productId: product.id, email });

    if (inserted) {
      res.redirect(`/changelog/${slug}?success=You're+now+subscribed!`);
    } else {
      // Already subscribed — silently succeed to avoid enumeration
      res.redirect(`/changelog/${slug}?success=You're+now+subscribed!`);
    }
  } catch (err) {
    console.error(err);
    res.redirect(`/changelog/${slug}?error=Failed+to+subscribe`);
  }
};

// ── GET /changelog/:slug/unsubscribe ─────────────────────────────────────────
exports.unsubscribe = async (req, res) => {
  const { slug }  = req.params;
  const { email } = req.query;

  if (!email) {
    return res.redirect(`/changelog/${slug}?error=Invalid+unsubscribe+link`);
  }

  try {
    const product = await Product.findBySlug(slug);
    if (!product) return res.redirect(`/changelog/${slug}?error=Product+not+found`);

    await Subscriber.deleteByEmailAndProductId(email, product.id);
    res.redirect(`/changelog/${slug}?success=You've+been+unsubscribed`);
  } catch (err) {
    console.error(err);
    res.redirect(`/changelog/${slug}?error=Failed+to+unsubscribe`);
  }
};
