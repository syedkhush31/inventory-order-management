// Builds the Express app. Product, customer, order, activity, account and settings routes are mounted behind the authenticate middleware.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const requireSameOrigin = require('./middleware/requireSameOrigin');
const createAuthRouter = require('./routes/authRoutes');
const createProductRouter = require('./routes/productRoutes');
const createCustomerRouter = require('./routes/customerRoutes');
const createOrderRouter = require('./routes/orderRoutes');
const createActivityRouter = require('./routes/activityRoutes');
const createAccountRouter = require('./routes/accountRoutes');
const createSettingsRouter = require('./routes/settingsRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// On Vercel every request arrives through one proxy; trust it so rate limits see the visitor's real IP.
if (process.env.VERCEL) app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(requireSameOrigin);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api/auth', createAuthRouter());
app.use('/api/products', createProductRouter());
app.use('/api/customers', createCustomerRouter());
app.use('/api/orders', createOrderRouter());
app.use('/api/activity', createActivityRouter());
app.use('/api/account', createAccountRouter());
app.use('/api/settings', createSettingsRouter());

app.use(notFound);
app.use(errorHandler);

module.exports = app;
