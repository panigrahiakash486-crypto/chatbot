# BudgetBot Backend Deployment Guide

## Overview
This guide covers deploying the BudgetBot backend API to various cloud platforms.

## Prerequisites
- Node.js 18+ installed locally
- Supabase project set up
- Stripe account configured
- OpenAI API key
- Domain name (optional)

## Environment Setup

### 1. Environment Variables
Copy `env.example` to `.env` and configure:

```bash
cp env.example .env
```

Required variables:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key
- `JWT_SECRET`: Strong secret for JWT signing
- `OPENAI_API_KEY`: OpenAI API key
- `STRIPE_SECRET_KEY`: Stripe secret key
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook secret

### 2. Database Setup
Run the SQL schema in your Supabase project:

```bash
# Execute the schema.sql file in your Supabase SQL editor
cat database/schema.sql
```

## Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

The API will be available at `http://localhost:5000`

### 3. Test Endpoints
```bash
# Health check
curl http://localhost:5000/health

# Get subscription plans
curl http://localhost:5000/api/subscription/plans
```

## Deployment Options

### Option 1: Vercel (Recommended)

1. **Install Vercel CLI**
```bash
npm i -g vercel
```

2. **Deploy**
```bash
vercel
```

3. **Configure Environment Variables**
In Vercel dashboard, add all environment variables from `.env`

4. **Configure Webhooks**
Update Stripe webhook URL to: `https://your-app.vercel.app/api/webhooks/stripe`

### Option 2: Railway

1. **Connect Repository**
- Go to Railway.app
- Connect your GitHub repository
- Select the backend folder

2. **Configure Environment Variables**
Add all environment variables in Railway dashboard

3. **Deploy**
Railway will automatically deploy on push to main branch

### Option 3: DigitalOcean App Platform

1. **Create App**
- Go to DigitalOcean App Platform
- Create new app from GitHub
- Select backend folder

2. **Configure Build Settings**
- Build Command: `npm run build`
- Run Command: `npm start`
- Source Directory: `/backend`

3. **Add Environment Variables**
Add all required environment variables

4. **Deploy**
DigitalOcean will build and deploy automatically

### Option 4: AWS EC2

1. **Launch EC2 Instance**
- Use Ubuntu 20.04 LTS
- Configure security groups (port 5000)

2. **Install Dependencies**
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2
```

3. **Deploy Application**
```bash
# Clone repository
git clone <your-repo>
cd budgetbot/backend

# Install dependencies
npm install

# Build application
npm run build

# Start with PM2
pm2 start dist/index.js --name budgetbot-api
pm2 startup
pm2 save
```

4. **Configure Nginx (Optional)**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option 5: Docker Deployment

1. **Build Docker Image**
```bash
docker build -t budgetbot-backend .
```

2. **Run Container**
```bash
docker run -d \
  --name budgetbot-api \
  -p 5000:5000 \
  --env-file .env \
  budgetbot-backend
```

3. **Docker Compose**
```bash
docker-compose up -d
```

## Production Configuration

### 1. Security Headers
The application includes security headers via Helmet.js:
- Content Security Policy
- X-Frame-Options
- X-Content-Type-Options
- X-XSS-Protection

### 2. Rate Limiting
- Global rate limit: 100 requests per 15 minutes
- Per-endpoint limits can be configured

### 3. CORS Configuration
Update `CORS_ORIGIN` to your frontend domain:
```env
CORS_ORIGIN=https://your-frontend-domain.com
```

### 4. Logging
- Logs are written to `logs/` directory
- Error logs: `logs/error.log`
- Combined logs: `logs/combined.log`
- Console logging in development

### 5. Health Checks
Health check endpoint: `GET /health`

## Monitoring & Maintenance

### 1. Log Monitoring
```bash
# View logs
tail -f logs/combined.log

# View error logs
tail -f logs/error.log
```

### 2. Performance Monitoring
Consider adding:
- Application Performance Monitoring (APM)
- Database query monitoring
- API response time tracking

### 3. Backup Strategy
- Supabase handles database backups
- Regular backup of application logs
- Environment variable backup

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
- Verify Supabase credentials
- Check network connectivity
- Ensure RLS policies are correct

2. **Stripe Webhook Failures**
- Verify webhook secret
- Check webhook URL is accessible
- Review Stripe dashboard for failed events

3. **OpenAI API Errors**
- Verify API key is valid
- Check rate limits
- Monitor token usage

4. **CORS Issues**
- Update CORS_ORIGIN environment variable
- Check frontend domain configuration

### Debug Mode
Enable debug logging:
```env
LOG_LEVEL=debug
NODE_ENV=development
```

## Scaling Considerations

### Horizontal Scaling
- Use load balancer (nginx, AWS ALB)
- Multiple application instances
- Shared session storage (Redis)

### Database Scaling
- Supabase handles database scaling
- Consider read replicas for heavy read workloads
- Monitor query performance

### Caching
- Implement Redis for caching
- Cache subscription plans
- Cache user sessions

## Security Checklist

- [ ] Environment variables secured
- [ ] JWT secret is strong and unique
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention (Supabase handles this)
- [ ] XSS protection enabled
- [ ] HTTPS enforced in production
- [ ] Webhook signature verification
- [ ] Regular security updates

## Support

For deployment issues:
1. Check application logs
2. Verify environment variables
3. Test endpoints individually
4. Review error messages
5. Check service status

## API Documentation

Once deployed, your API will be available at:
- Health Check: `GET /health`
- Authentication: `POST /api/auth/*`
- Chat: `GET|POST /api/chat/*`
- Subscriptions: `GET|POST /api/subscription/*`
- User: `GET|PUT /api/user/*`
- Webhooks: `POST /api/webhooks/*`



