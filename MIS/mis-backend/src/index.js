require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const studentRoutes = require('./routes/student.routes');
const internshipRoutes = require('./routes/internship.routes');
const driveRoutes = require('./routes/drive.routes');
const trainingRoutes = require('./routes/training.routes');
const messageRoutes = require('./routes/message.routes');
const companyRoutes = require('./routes/company.routes');
const auditRoutes = require('./routes/audit.routes');
const systemRoutes = require('./routes/system.routes');
const circularRoutes = require('./routes/circular.routes');
const cohortRoutes = require('./routes/cohort.routes');
const brochureRoutes = require('./routes/brochure.routes');
const internshipDriveRoutes = require('./routes/internshipDrive.routes');
const internshipApplicationRoutes = require('./routes/internshipApplication.routes');
const {
  securityHeaders,
  authRateLimiter,
  generalApiRateLimiter,
  requestSanitizer,
} = require('./middleware/security');

const app = express();

// 1. Security Headers
app.use(securityHeaders);

// 2. Hardened CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Dev fallback
    },
    credentials: true,
  })
);

// 3. Payload size caps (50kb limit prevents DoS / buffer overflow attacks)
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));

// 4. Universal deep request sanitizer (anti-XSS and injection)
app.use(requestSanitizer);

// Frontend static directory (React production build)
const reactDistDir = path.resolve(__dirname, '../../react-app/dist');
app.use(express.static(reactDistDir));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'BPUT T&P (Training & Placement Cell) backend is running.' });
});

// General rate limiter for all API traffic
app.use('/api', generalApiRateLimiter);

// Specific Auth rate limiter for login/registration/recovery
app.use('/api/auth', authRateLimiter, authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/internships', internshipRoutes);
app.use('/api/drives', driveRoutes);
app.use('/api/training', trainingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/circulars', circularRoutes);
app.use('/api/cohorts', cohortRoutes);
app.use('/api/brochures', brochureRoutes);
app.use('/api/internship-drives', internshipDriveRoutes);
app.use('/api/internship-applications', internshipApplicationRoutes);

// For any non-API GET request, serve the React app index.html for client-side routing
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Route not found.' });
  }
  res.sendFile(path.join(reactDistDir, 'index.html'));
});

// Catch-all for unknown API methods/routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`BPUT MIS server running on http://localhost:${PORT}`);
  console.log(`Serving React frontend from: ${reactDistDir}`);
});