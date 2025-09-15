# BudgetBot Backend API

A robust, scalable backend API for the BudgetBot AI Budgeting Assistant application. Built with Node.js, Express, TypeScript, and Supabase.

## 🚀 Features

### Core Functionality
- **Authentication System**: JWT-based auth with Supabase integration
- **AI Chat API**: OpenAI-powered budgeting assistant with intelligent responses
- **Subscription Management**: Stripe integration for payment processing
- **Chat Sessions**: Persistent conversation management
- **Usage Tracking**: Comprehensive analytics and limits enforcement
- **Webhook Handling**: Real-time payment and subscription updates

### Security & Performance
- **Rate Limiting**: Configurable request limits per endpoint
- **Input Validation**: Comprehensive request validation with express-validator
- **Error Handling**: Centralized error management with detailed logging
- **Security Headers**: Helmet.js for security headers
- **CORS Configuration**: Flexible cross-origin resource sharing
- **JWT Authentication**: Secure token-based authentication

### Database & Storage
- **Supabase Integration**: PostgreSQL database with real-time capabilities
- **Row Level Security**: Database-level access control
- **Optimized Queries**: Efficient database operations with proper indexing
- **Data Validation**: Type-safe database operations

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT + Supabase Auth
- **Payments**: Stripe
- **AI**: OpenAI GPT-3.5-turbo
- **Logging**: Winston
- **Validation**: express-validator
- **Security**: Helmet, bcryptjs

## 📁 Project Structure

```
backend/
├── src/
│   ├── controllers/          # Request handlers
│   ├── middleware/           # Custom middleware
│   │   ├── auth.ts          # Authentication middleware
│   │   └── errorHandler.ts  # Error handling middleware
│   ├── routes/              # API route definitions
│   │   ├── auth.ts          # Authentication routes
│   │   ├── chat.ts          # Chat and AI routes
│   │   ├── subscription.ts  # Subscription management
│   │   ├── user.ts          # User profile management
│   │   └── webhooks.ts      # Webhook handlers
│   ├── services/            # Business logic services
│   │   ├── database.ts      # Database operations
│   │   ├── ai.ts           # AI service integration
│   │   └── payment.ts      # Payment processing
│   ├── types/              # TypeScript type definitions
│   ├── utils/              # Utility functions
│   └── index.ts            # Application entry point
├── database/
│   └── schema.sql          # Database schema
├── logs/                   # Application logs
├── Dockerfile             # Docker configuration
├── docker-compose.yml     # Docker Compose setup
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
└── DEPLOYMENT.md          # Deployment guide
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account
- Stripe account
- OpenAI API key

### Installation

1. **Clone and Install**
```bash
git clone <repository-url>
cd budgetbot/backend
npm install
```

2. **Environment Setup**
```bash
cp env.example .env
# Edit .env with your configuration
```

3. **Database Setup**
- Create a Supabase project
- Run the SQL schema from `database/schema.sql`
- Update environment variables with your Supabase credentials

4. **Start Development Server**
```bash
npm run dev
```

The API will be available at `http://localhost:5000`

## 📚 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <jwt_token>
```

### Chat Endpoints

#### Create Chat Session
```http
POST /api/chat/sessions
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "title": "Budget Planning Session"
}
```

#### Send Message
```http
POST /api/chat/sessions/:id/messages
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "message": "How do I create a budget?"
}
```

#### Get Chat Sessions
```http
GET /api/chat/sessions
Authorization: Bearer <jwt_token>
```

### Subscription Endpoints

#### Get Available Plans
```http
GET /api/subscription/plans
```

#### Create Checkout Session
```http
POST /api/subscription/create-checkout
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "plan_id": "pro-plan-id",
  "success_url": "https://app.budgetbot.com/success",
  "cancel_url": "https://app.budgetbot.com/cancel"
}
```

#### Get Current Subscription
```http
GET /api/subscription/current
Authorization: Bearer <jwt_token>
```

### User Endpoints

#### Get User Profile
```http
GET /api/user/profile
Authorization: Bearer <jwt_token>
```

#### Update Profile
```http
PUT /api/user/profile
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "name": "Updated Name",
  "email": "newemail@example.com"
}
```

#### Get Usage Statistics
```http
GET /api/user/stats
Authorization: Bearer <jwt_token>
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port | No (default: 5000) |
| `NODE_ENV` | Environment | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `OPENAI_API_KEY` | OpenAI API key | Yes |
| `STRIPE_SECRET_KEY` | Stripe secret key | Yes |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | Yes |
| `CORS_ORIGIN` | Allowed CORS origin | Yes |

### Database Schema

The application uses the following main tables:
- `profiles`: User profiles and subscription info
- `chat_sessions`: Chat conversation sessions
- `messages`: Individual chat messages
- `subscription_plans`: Available subscription tiers
- `usage_stats`: User usage tracking
- `payment_intents`: Payment transaction records

## 🔒 Security Features

### Authentication
- JWT-based authentication with configurable expiration
- Password hashing with bcryptjs
- Secure token generation and validation

### Authorization
- Role-based access control
- Subscription plan enforcement
- Resource ownership validation

### Input Validation
- Request body validation with express-validator
- SQL injection prevention (Supabase handles this)
- XSS protection with input sanitization

### Rate Limiting
- Global rate limiting (100 requests per 15 minutes)
- Per-endpoint rate limiting capabilities
- IP-based and user-based limiting

## 📊 Monitoring & Logging

### Logging
- Structured logging with Winston
- Error tracking and monitoring
- Request/response logging
- Performance metrics

### Health Checks
- Health check endpoint at `/health`
- Database connectivity monitoring
- Service status reporting

## 🚀 Deployment

### Docker Deployment
```bash
# Build image
docker build -t budgetbot-backend .

# Run container
docker run -d -p 5000:5000 --env-file .env budgetbot-backend
```

### Docker Compose
```bash
docker-compose up -d
```

### Cloud Deployment
See `DEPLOYMENT.md` for detailed deployment instructions for:
- Vercel
- Railway
- DigitalOcean App Platform
- AWS EC2
- Google Cloud Platform

## 🧪 Testing

### Run Tests
```bash
npm test
```

### Test Coverage
```bash
npm run test:coverage
```

### API Testing
Use tools like Postman or curl to test endpoints:

```bash
# Health check
curl http://localhost:5000/health

# Get subscription plans
curl http://localhost:5000/api/subscription/plans
```

## 🔄 Webhooks

### Stripe Webhooks
The application handles the following Stripe webhook events:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`

### Webhook Security
- Signature verification using Stripe webhook secrets
- Idempotency handling
- Error logging and monitoring

## 📈 Performance

### Optimization Features
- Database query optimization
- Response compression
- Efficient error handling
- Memory usage monitoring

### Scaling Considerations
- Horizontal scaling support
- Database connection pooling
- Caching strategies
- Load balancing ready

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Verify Supabase credentials
   - Check network connectivity
   - Ensure RLS policies are correct

2. **Authentication Failures**
   - Verify JWT secret configuration
   - Check token expiration settings
   - Validate user permissions

3. **Payment Processing Issues**
   - Verify Stripe credentials
   - Check webhook configuration
   - Review payment intent status

4. **AI Service Errors**
   - Verify OpenAI API key
   - Check rate limits
   - Monitor token usage

### Debug Mode
Enable debug logging:
```env
LOG_LEVEL=debug
NODE_ENV=development
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the deployment guide
- Contact the development team

---

Built with ❤️ using Node.js, TypeScript, and Express



