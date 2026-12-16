const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const clearanceRoutes = require('./routes/clearanceRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve static frontend files from parent directory
app.use(express.static(path.join(__dirname, '..')));

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ClearPass API' });
});

app.use('/api/clearance', clearanceRoutes);
app.use('/api/auth', authRoutes);

app.listen(PORT, () => {
  console.log(`ClearPass server running on http://localhost:${PORT}`);
});
