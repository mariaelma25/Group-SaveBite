const path = require('node:path');
module.exports = function registerFeatures(app, db) {
  for (const page of ['meals', 'waste', 'signout']) {
    app.get(['/' + page, '/' + page + '.html'], (req, res) => {
      res.set('Cache-Control', 'no-store');
      if (!req.session.userId) return res.redirect('/signin.html');
      res.sendFile(path.join(__dirname, page + '.html'));
    });
  }
  db.exec(`CREATE TABLE IF NOT EXISTS food_history (
    id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL, quantity INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('used','wasted')),
    recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const find = db.prepare('SELECT name, quantity FROM food_items WHERE id=? AND user_id=?');
  const record = db.prepare('INSERT INTO food_history(user_id,name,quantity,status) VALUES(?,?,?,?)');
  const remove = db.prepare('DELETE FROM food_items WHERE id=? AND user_id=?');
  for (const status of ['used','wasted']) {
    app.post('/inventory/:id/' + status, (req,res,next) => {
      const user = req.session.userId;
      if (!user) return res.redirect(303,'/signin.html');
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id < 1) return res.sendStatus(404);
      db.exec('BEGIN IMMEDIATE');
      try {
        const item = find.get(id,user);
        if (!item) { db.exec('ROLLBACK'); return res.sendStatus(404); }
        record.run(user,item.name,item.quantity,status);
        remove.run(id,user);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); return next(error); }
      res.redirect(303,'/dashboard');
    });
  }
  app.get('/api/waste', (req,res) => {
    if (!req.session.userId) return res.status(401).json({error:'Sign in first.'});
    res.set('Cache-Control','no-store');
    res.json(db.prepare('SELECT name,quantity,status,recorded_at FROM food_history WHERE user_id=? ORDER BY recorded_at DESC,id DESC').all(req.session.userId));
  });
};
