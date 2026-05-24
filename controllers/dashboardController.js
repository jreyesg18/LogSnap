const Product        = require('../models/Product');
const ChangelogEntry = require('../models/ChangelogEntry');
const Subscriber     = require('../models/Subscriber');
const { sendNewEntryEmails } = require('../utils/mailer');

// ── GET /dashboard ───────────────────────────────────────────────────────────
exports.showDashboard = async (req, res) => {
  try {
    const products = await Product.findByUserId(req.user.id);
    res.render('dashboard/index', {
      title:   'Dashboard',
      user:    req.user,
      products,
      success: req.query.success || null,
      error:   req.query.error   || null,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/dashboard?error=Failed+to+load+dashboard');
  }
};

// ── POST /dashboard/products ─────────────────────────────────────────────────
exports.createProduct = async (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.redirect('/dashboard?error=Product+name+is+required');
  }
  try {
    await Product.create({ userId: req.user.id, name: name.trim(), description });
    res.redirect('/dashboard?success=Product+created+successfully');
  } catch (err) {
    console.error(err);
    res.redirect('/dashboard?error=Failed+to+create+product');
  }
};

// ── POST /dashboard/products/:id/update ──────────────────────────────────────
exports.updateProduct = async (req, res) => {
  const { name, description } = req.body;
  const { id } = req.params;
  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');
    await Product.update({ id, name: name.trim(), description });
    res.redirect(`/dashboard/products/${id}?success=Product+updated`);
  } catch (err) {
    console.error(err);
    res.redirect(`/dashboard/products/${id}?error=Failed+to+update+product`);
  }
};

// ── POST /dashboard/products/:id/delete ──────────────────────────────────────
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');
    await Product.delete(id);
    res.redirect('/dashboard?success=Product+deleted');
  } catch (err) {
    console.error(err);
    res.redirect('/dashboard?error=Failed+to+delete+product');
  }
};

// ── GET /dashboard/products/:id ──────────────────────────────────────────────
exports.showProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');

    const [entries, subscribers] = await Promise.all([
      ChangelogEntry.findByProductId(id),
      Subscriber.findByProductId(id),
    ]);

    const appUrl = process.env.APP_URL || 'http://localhost:3000';

    res.render('dashboard/product', {
      title:       product.name,
      user:        req.user,
      product,
      entries,
      subscribers,
      appUrl,
      success:     req.query.success || null,
      error:       req.query.error   || null,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/dashboard?error=Failed+to+load+product');
  }
};

// ── GET /dashboard/products/:id/entries/new ──────────────────────────────────
exports.showNewEntry = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');

    res.render('dashboard/editor', {
      title:   'New Entry',
      user:    req.user,
      product,
      entry:   null,
      error:   req.query.error || null,
    });
  } catch (err) {
    console.error(err);
    res.redirect(`/dashboard/products/${id}?error=Failed+to+load+editor`);
  }
};

// ── POST /dashboard/products/:id/entries ─────────────────────────────────────
exports.createEntry = async (req, res) => {
  const { id } = req.params;
  const { title, version, content, category, published_at } = req.body;

  if (!title || !content || !category) {
    return res.redirect(`/dashboard/products/${id}/entries/new?error=Title,+content+and+category+are+required`);
  }

  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');

    const entry = await ChangelogEntry.create({
      productId:   id,
      title:       title.trim(),
      version:     version ? version.trim() : null,
      content,
      category,
      publishedAt: published_at || new Date().toISOString().split('T')[0],
    });

    // Fire-and-forget email notifications
    Subscriber.findByProductId(id)
      .then((subscribers) => {
        if (subscribers.length > 0) {
          sendNewEntryEmails(product, entry, subscribers).catch(console.error);
        }
      })
      .catch(console.error);

    res.redirect(`/dashboard/products/${id}?success=Entry+published+successfully`);
  } catch (err) {
    console.error(err);
    res.redirect(`/dashboard/products/${id}/entries/new?error=Failed+to+publish+entry`);
  }
};

// ── GET /dashboard/products/:id/entries/:entryId/edit ────────────────────────
exports.showEditEntry = async (req, res) => {
  const { id, entryId } = req.params;
  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');

    const entry = await ChangelogEntry.findByIdAndProductId(entryId, id);
    if (!entry) return res.redirect(`/dashboard/products/${id}?error=Entry+not+found`);

    res.render('dashboard/editor', {
      title:   `Edit: ${entry.title}`,
      user:    req.user,
      product,
      entry,
      error:   req.query.error || null,
    });
  } catch (err) {
    console.error(err);
    res.redirect(`/dashboard/products/${id}?error=Failed+to+load+editor`);
  }
};

// ── POST /dashboard/products/:id/entries/:entryId/update ─────────────────────
exports.updateEntry = async (req, res) => {
  const { id, entryId } = req.params;
  const { title, version, content, category, published_at } = req.body;

  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');

    await ChangelogEntry.update({
      id:          entryId,
      title:       title.trim(),
      version:     version ? version.trim() : null,
      content,
      category,
      publishedAt: published_at,
    });

    res.redirect(`/dashboard/products/${id}?success=Entry+updated+successfully`);
  } catch (err) {
    console.error(err);
    res.redirect(`/dashboard/products/${id}/entries/${entryId}/edit?error=Failed+to+update+entry`);
  }
};

// ── POST /dashboard/products/:id/entries/:entryId/delete ─────────────────────
exports.deleteEntry = async (req, res) => {
  const { id, entryId } = req.params;
  try {
    const product = await Product.findByIdAndUserId(id, req.user.id);
    if (!product) return res.redirect('/dashboard?error=Product+not+found');

    await ChangelogEntry.delete(entryId);
    res.redirect(`/dashboard/products/${id}?success=Entry+deleted`);
  } catch (err) {
    console.error(err);
    res.redirect(`/dashboard/products/${id}?error=Failed+to+delete+entry`);
  }
};
