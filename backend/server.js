const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const waterRoutes = require('./routes/water');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const userRoutes = require('./routes/userRoutes');
const habitRoutes = require('./routes/habitRoutes');

app.use('/api/water', waterRoutes);
app.use('/api/users', userRoutes);
app.use('/api/habits', habitRoutes);

app.get('/', (req, res) => {
    res.send('API is working!');
});

// 🔥 Only ONE app.listen() — inside mongoose.connect
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('✅ MongoDB connected to DB:', mongoose.connection.name);
    app.listen(PORT, () => {
        console.log(`✅ Server running on port ${PORT}`);
    });
}).catch(err => {
    console.error('❌ MongoDB connection error:', err);
});
