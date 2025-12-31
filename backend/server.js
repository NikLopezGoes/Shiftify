import express from 'express';
import dotenv from "dotenv";
import { connectDB } from './config/db.js';
import cors from "cors";
dotenv.config();

const app = express();
app.use(express.json());




// Importing routes
import usersRoutes from './routes/users.route.js';
import scheduleRoutes from './routes/schedule.route.js';
import shiftsRoutes from './routes/shifts.route.js';
import availabilityRoutes from './routes/availability.route.js';  

const PORT = process.env.PORT || 5002;


// Configure CORS to allow frontend requests
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use('/api/users', usersRoutes);  
app.use('/api/schedules', scheduleRoutes);  
app.use('/api/shifts', shiftsRoutes);
app.use('/api/availability', availabilityRoutes);  

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.listen(PORT, () => {
  connectDB();
  console.log(`Server started at port http://localhost:${PORT}`);
});
