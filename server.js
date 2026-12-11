const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');

const app = express();
app.use(cors());          // allow requests from GitHub Pages
app.use(express.json());  // read JSON sent in POST/PUT requests

// Logger middleware: prints date/time, HTTP method and URL of every request
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

const client = new MongoClient(process.env.MONGO_URI);
let db;

// GET /lessons: returns all lessons as JSON
app.get('/lessons', async (req, res) => {
  const lessons = await db.collection('lessons').find({}).toArray();
  res.json(lessons);
});

// Static file middleware: serves lesson images, or an error if missing
const path = require('path');
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/images', (req, res) => {
  res.status(404).json({ error: 'Image not found' });
});

// POST /orders: saves a new order
app.post('/orders', async (req, res) => {
  const result = await db.collection('orders').insertOne(req.body);
  res.json({ message: 'Order saved', id: result.insertedId });
});

// PUT /lessons/:id: updates any attribute of a lesson
app.put('/lessons/:id', async (req, res) => {
  const result = await db.collection('lessons').updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: req.body }
  );
  res.json({ message: 'Lesson updated', matched: result.matchedCount });
});
// GET /enrolment/:lessonid: how many spaces of a lesson have been bought
app.get('/enrolment/:lessonid', async (req, res) => {
  const id = req.params.lessonid;
  const orders = await db.collection('orders').find({ lessonIDs: id }).toArray();
  let count = 0;
  orders.forEach(order => {
    order.lessonIDs.forEach(lessonId => { if (lessonId === id) count++; });
  });
  res.json({ lessonId: id, enrolment: count });
});
// GET /search?q=...: searches topic, location, price and space
app.get('/search', async (req, res) => {
  const q = (req.query.q || '').toLowerCase();
  const lessons = await db.collection('lessons').find({}).toArray();
  const results = lessons.filter(lesson =>
    lesson.topic.toLowerCase().includes(q) ||
    lesson.location.toLowerCase().includes(q) ||
    String(lesson.price).includes(q) ||
    String(lesson.space).includes(q)
  );
  res.json(results);
});
// PUT /lessons/:id: updates any attribute of a lesson
app.put('/lessons/:id', async (req, res) => {
  try {
    const result = await db.collection('lessons').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: req.body }
    );
    res.json({ message: 'Lesson updated', matched: result.matchedCount });
  } catch (err) {
    res.status(400).json({ error: 'Invalid lesson id' });
  }
});
// POST /orders: saves a new order
app.post('/orders', async (req, res) => {
  try {
    const result = await db.collection('orders').insertOne(req.body);
    res.json({ message: 'Order saved', id: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: 'Could not save order' });
  }
});
// Any other route: not found
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

client.connect().then(() => {
  db = client.db('afterschool');
  console.log('Connected to MongoDB');
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
});