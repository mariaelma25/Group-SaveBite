const categories = ['Produce', 'Dairy', 'Protein', 'Grains', 'Other'];

// Use the same checks when adding or editing an item.
function readFood(body) {
  const { name, quantity, category, expiry } = body ?? {};
  const foodName = typeof name === 'string' ? name.trim() : '';
  const foodQuantity = typeof quantity === 'string' ? Number(quantity) : NaN;
  const date = typeof expiry === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(expiry)
    ? new Date(`${expiry}T00:00:00Z`)
    : new Date(NaN);

  if (
    !foodName || foodName.length > 80 ||
    !Number.isInteger(foodQuantity) || foodQuantity < 1 || foodQuantity > 999 ||
    !categories.includes(category) ||
    Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== expiry
  ) {
    return null;
  }

  return { name: foodName, quantity: foodQuantity, category, expiry };
}

function invalidFood(res) {
  return res.status(400).send(
    'Check the food name, quantity, category, and expiry date. ' +
    '<a href="/dashboard">Back to dashboard</a>'
  );
}

function itemNotFound(res) {
  return res.status(404).send(
    'Food item not found. <a href="/dashboard">Back to dashboard</a>'
  );
}

module.exports = function registerInventoryRoutes(app, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS food_items (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 999),
      category TEXT NOT NULL,
      expiry TEXT NOT NULL
    )
  `);

  const addFood = db.prepare(`
    INSERT INTO food_items (user_id, name, quantity, category, expiry)
    VALUES (?, ?, ?, ?, ?)
  `);

  const listFood = db.prepare(`
    SELECT id, name, quantity, category, expiry
    FROM food_items
    WHERE user_id = ?
    ORDER BY expiry, id
  `);

  // Match both the item and its owner for every change.
  const editFood = db.prepare(`
    UPDATE food_items
    SET name = ?, quantity = ?, category = ?, expiry = ?
    WHERE id = ? AND user_id = ?
  `);

  const removeFood = db.prepare(`
    DELETE FROM food_items WHERE id = ? AND user_id = ?
  `);

  app.post('/inventory', (req, res) => {
    const userId = req.session.userId;
    if (!userId) return res.redirect(303, '/signin.html');

    const food = readFood(req.body);
    if (!food) return invalidFood(res);

    addFood.run(userId, food.name, food.quantity, food.category, food.expiry);
    res.redirect(303, '/dashboard');
  });

  app.get('/api/inventory', (req, res) => {
    const userId = req.session.userId;
    if (!userId) return res.status(401).json({ error: 'Sign in first.' });

    res.set('Cache-Control', 'no-store');
    res.json(listFood.all(userId));
  });

  app.post('/inventory/:id/edit', (req, res) => {
    const userId = req.session.userId;
    if (!userId) return res.redirect(303, '/signin.html');

    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return itemNotFound(res);

    const food = readFood(req.body);
    if (!food) return invalidFood(res);

    const result = editFood.run(
      food.name, food.quantity, food.category, food.expiry, id, userId
    );
    if (result.changes === 0) return itemNotFound(res);

    res.redirect(303, '/dashboard');
  });

  app.post('/inventory/:id/remove', (req, res) => {
    const userId = req.session.userId;
    if (!userId) return res.redirect(303, '/signin.html');

    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return itemNotFound(res);

    const result = removeFood.run(id, userId);
    if (result.changes === 0) return itemNotFound(res);

    res.redirect(303, '/dashboard');
  });
};