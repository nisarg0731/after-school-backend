const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');

const app = express();
app.use(cors());          // allow requests from GitHub Pages
app.use(express.json());  // read JSON sent in POST/PUT requests

// Logger middleware: prints every request to the console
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

client.connect().then(() => {
  db = client.db('afterschool');
  console.log('Connected to MongoDB');
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
});
