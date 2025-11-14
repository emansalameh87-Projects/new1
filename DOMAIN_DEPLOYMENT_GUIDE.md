# 🚀 Production Deployment Guide - Custom Domain Setup

**For:** Volume Fashion Collection Inventory System  
**Target:** Custom domain deployment  
**Environment:** Production-ready setup

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Deployment Options](#deployment-options)
3. [Step-by-Step Deployment](#step-by-step-deployment)
4. [Domain Configuration](#domain-configuration)
5. [SSL/HTTPS Setup](#ssl-https-setup)
6. [Environment Configuration](#environment-configuration)
7. [Database Setup](#database-setup)
8. [Post-Deployment Tasks](#post-deployment-tasks)
9. [Monitoring & Maintenance](#monitoring-maintenance)
10. [Troubleshooting](#troubleshooting)

---

## 🎯 Prerequisites

### What You Need

**Domain & Hosting:**
- ✅ Custom domain (e.g., inventory.volumefashion.com)
- ✅ Domain registrar access (GoDaddy, Namecheap, etc.)
- ✅ Hosting provider account (options below)

**Current System:**
- ✅ Your Replit project with all code
- ✅ Database credentials (Neon PostgreSQL)
- ✅ Email credentials (Gmail)
- ✅ Environment variables documented

**Access:**
- ✅ Domain DNS management access
- ✅ Hosting platform access
- ✅ GitHub account (recommended)
- ✅ Command line access

---

## 🏢 Deployment Options

### Option 1: Vercel (Recommended) ⭐

**Best For:** Quick deployment, automatic scaling, free SSL  
**Cost:** Free tier available (plenty for your needs)  
**Difficulty:** ⭐ Easy  
**Time:** 15-30 minutes

**Pros:**
- ✅ Free SSL certificate
- ✅ Automatic deployments from Git
- ✅ Easy domain configuration
- ✅ Great performance
- ✅ Built-in CDN
- ✅ Zero-downtime deployments

**Cons:**
- ⚠️ Serverless functions have 10s timeout (usually fine)
- ⚠️ Limited to 100GB bandwidth on free tier

---

### Option 2: Railway

**Best For:** Full Node.js support, WebSocket support  
**Cost:** $5/month minimum  
**Difficulty:** ⭐⭐ Moderate  
**Time:** 30 minutes

**Pros:**
- ✅ Full Node.js environment
- ✅ Easy domain setup
- ✅ Automatic SSL
- ✅ Great for WebSocket apps
- ✅ PostgreSQL included

**Cons:**
- ⚠️ Not free (but affordable)
- ⚠️ Usage-based billing

---

### Option 3: DigitalOcean App Platform

**Best For:** Professional production setup  
**Cost:** $5-12/month  
**Difficulty:** ⭐⭐ Moderate  
**Time:** 45 minutes

**Pros:**
- ✅ Professional infrastructure
- ✅ Great documentation
- ✅ Scalable
- ✅ Automatic SSL
- ✅ Good support

**Cons:**
- ⚠️ Paid service
- ⚠️ More configuration needed

---

### Option 4: Traditional VPS (DigitalOcean Droplet, Linode, AWS)

**Best For:** Full control, complex needs  
**Cost:** $5-20/month  
**Difficulty:** ⭐⭐⭐⭐ Advanced  
**Time:** 2-3 hours

**Pros:**
- ✅ Complete control
- ✅ Custom configurations
- ✅ Can host multiple apps
- ✅ SSH access

**Cons:**
- ⚠️ Requires server management skills
- ⚠️ Manual SSL setup
- ⚠️ Security management responsibility
- ⚠️ More complex deployment

---

## 🚀 Recommended Path: Vercel Deployment

I'll provide detailed steps for **Vercel** (easiest and free) and **VPS** (most control).

---

## 📦 OPTION A: Vercel Deployment (Recommended)

### Step 1: Prepare Your Code for Vercel

#### 1.1 Create `vercel.json` in project root:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "server/index.ts",
      "use": "@vercel/node"
    },
    {
      "src": "client/dist/**",
      "use": "@vercel/static"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server/index.ts"
    },
    {
      "src": "/(.*)",
      "dest": "client/dist/$1"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

#### 1.2 Update `package.json` scripts:

```json
{
  "scripts": {
    "build": "npm run build:client && npm run build:server",
    "build:client": "cd client && npm run build",
    "build:server": "tsc -p server/tsconfig.json",
    "vercel-build": "npm run build"
  }
}
```

#### 1.3 Push code to GitHub:

```bash
# Initialize git if not already done
git init

# Add all files
git add .

# Commit
git commit -m "Production ready deployment"

# Create GitHub repository (do this on github.com)
# Then link and push:
git remote add origin https://github.com/yourusername/volume-fashion-inventory.git
git branch -M main
git push -u origin main
```

---

### Step 2: Deploy to Vercel

#### 2.1 Create Vercel Account:
1. Go to https://vercel.com
2. Sign up with GitHub (recommended)
3. Connect your GitHub account

#### 2.2 Import Project:
1. Click "Add New Project"
2. Select your GitHub repository
3. Vercel will auto-detect framework settings

#### 2.3 Configure Environment Variables:

In Vercel dashboard, add these environment variables:

```bash
# Database
DATABASE_URL=your-neon-postgresql-url

# Session
SESSION_SECRET=your-random-32-char-string

# Email
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password

# CSRF
CSRF_SECRET=another-random-32-char-string

# Twilio (if using)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=your-twilio-phone

# App URL
APP_URL=https://yourdomain.com

# Environment
NODE_ENV=production
```

#### 2.4 Deploy:
1. Click "Deploy"
2. Wait 2-3 minutes for build
3. Your app is live at `yourproject.vercel.app`

---

### Step 3: Configure Custom Domain

#### 3.1 In Vercel Dashboard:
1. Go to your project
2. Click "Settings" → "Domains"
3. Add your domain (e.g., `inventory.volumefashion.com`)

#### 3.2 You'll get DNS configuration instructions:

**For Subdomain (inventory.volumefashion.com):**
- Type: `CNAME`
- Name: `inventory`
- Value: `cname.vercel-dns.com`

**For Root Domain (volumefashion.com):**
- Type: `A`
- Name: `@`
- Value: `76.76.21.21`

#### 3.3 Update DNS (at your domain registrar):

**GoDaddy:**
1. Log in to GoDaddy
2. Go to "My Products" → "Domains"
3. Click "DNS" for your domain
4. Click "Add" → Select record type (CNAME or A)
5. Enter name and value from Vercel
6. Save

**Namecheap:**
1. Log in to Namecheap
2. Go to "Domain List"
3. Click "Manage" for your domain
4. Go to "Advanced DNS"
5. Add new record (CNAME or A)
6. Enter values from Vercel
7. Save

**Cloudflare:**
1. Log in to Cloudflare
2. Select your domain
3. Go to "DNS"
4. Add record (CNAME or A)
5. Disable proxy (orange cloud) initially
6. Save

#### 3.4 Wait for DNS Propagation:
- Usually 5-30 minutes
- Can take up to 48 hours (rare)
- Check status at: https://dnschecker.org

#### 3.5 SSL Certificate:
- Vercel automatically provisions SSL
- Usually ready in 10-60 minutes
- Your site will be available at https://yourdomain.com

---

## 📦 OPTION B: VPS Deployment (Full Control)

### Step 1: Create VPS Server

#### 1.1 Choose Provider & Create Server:

**DigitalOcean Droplet:**
1. Go to https://digitalocean.com
2. Create account
3. Click "Create" → "Droplets"
4. Choose:
   - **OS:** Ubuntu 22.04 LTS
   - **Plan:** Basic ($6/month = 1GB RAM, 1 CPU)
   - **Datacenter:** Nearest to your users
   - **Authentication:** SSH keys (recommended) or password
5. Create Droplet
6. Note your server IP address

---

### Step 2: Initial Server Setup

#### 2.1 Connect via SSH:

```bash
ssh root@your_server_ip
```

#### 2.2 Update system:

```bash
apt update && apt upgrade -y
```

#### 2.3 Create non-root user:

```bash
adduser deploy
usermod -aG sudo deploy
```

#### 2.4 Setup firewall:

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

#### 2.5 Switch to deploy user:

```bash
su - deploy
```

---

### Step 3: Install Required Software

#### 3.1 Install Node.js (v20 LTS):

```bash
# Add NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Install Node.js
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version
```

#### 3.2 Install PostgreSQL Client:

```bash
sudo apt install -y postgresql-client
```

#### 3.3 Install Nginx:

```bash
sudo apt install -y nginx
```

#### 3.4 Install PM2 (Process Manager):

```bash
sudo npm install -g pm2
```

#### 3.5 Install Git:

```bash
sudo apt install -y git
```

---

### Step 4: Deploy Application

#### 4.1 Clone your repository:

```bash
cd /home/deploy
git clone https://github.com/yourusername/volume-fashion-inventory.git app
cd app
```

#### 4.2 Install dependencies:

```bash
npm install
```

#### 4.3 Create environment file:

```bash
nano .env
```

Add your environment variables:

```bash
# Database
DATABASE_URL=your-neon-postgresql-url

# Session
SESSION_SECRET=your-random-secret-here

# Email
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password

# CSRF
CSRF_SECRET=another-random-secret

# Twilio
TWILIO_ACCOUNT_SID=your-sid
TWILIO_AUTH_TOKEN=your-token
TWILIO_PHONE_NUMBER=your-number

# App
APP_URL=https://yourdomain.com
NODE_ENV=production
PORT=3000
```

Save (Ctrl+O, Enter, Ctrl+X)

#### 4.4 Build the application:

```bash
npm run build
```

#### 4.5 Start with PM2:

```bash
pm2 start npm --name "volume-fashion-inventory" -- start
pm2 save
pm2 startup
# Run the command it outputs
```

#### 4.6 Verify it's running:

```bash
pm2 status
curl localhost:3000  # Should return HTML
```

---

### Step 5: Configure Nginx

#### 5.1 Create Nginx configuration:

```bash
sudo nano /etc/nginx/sites-available/inventory
```

Add this configuration:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Increase file upload size
    client_max_body_size 50M;
}
```

Save and exit (Ctrl+O, Enter, Ctrl+X)

#### 5.2 Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/inventory /etc/nginx/sites-enabled/
sudo nginx -t  # Test configuration
sudo systemctl restart nginx
```

---

### Step 6: Configure Domain DNS

#### 6.1 Point domain to server:

In your domain registrar (GoDaddy, Namecheap, etc.):

**For main domain:**
- Type: `A`
- Name: `@`
- Value: `your_server_ip`
- TTL: `300`

**For www subdomain:**
- Type: `A`
- Name: `www`
- Value: `your_server_ip`
- TTL: `300`

**For subdomain (if using inventory.volumefashion.com):**
- Type: `A`
- Name: `inventory`
- Value: `your_server_ip`
- TTL: `300`

---

### Step 7: Setup SSL Certificate (Let's Encrypt)

#### 7.1 Install Certbot:

```bash
sudo apt install -y certbot python3-certbot-nginx
```

#### 7.2 Get SSL certificate:

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Follow prompts:
- Enter email address
- Agree to terms
- Choose to redirect HTTP to HTTPS (recommended)

#### 7.3 Test auto-renewal:

```bash
sudo certbot renew --dry-run
```

Your site is now available at https://yourdomain.com! 🎉

---

## 🔧 Environment Variables Reference

### Required Environment Variables:

```bash
# Database (from Neon)
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=require

# Security
SESSION_SECRET=generate-with-openssl-rand-hex-32
CSRF_SECRET=generate-with-openssl-rand-hex-32

# Email (Gmail App Password)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=16-char-app-password-no-spaces

# Twilio (Optional - for WhatsApp)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Application
NODE_ENV=production
PORT=3000
APP_URL=https://yourdomain.com
```

### Generate Secure Secrets:

```bash
# On your local machine or server:
openssl rand -hex 32  # For SESSION_SECRET
openssl rand -hex 32  # For CSRF_SECRET
```

---

## 📊 Database Migration

### Step 1: Ensure Database is Ready

Your Neon PostgreSQL should already be set up. Verify:

```bash
# Test connection (from your server)
psql $DATABASE_URL -c "SELECT version();"
```

### Step 2: Run Migrations

```bash
# In your project directory
npm run db:push

# Or if using Drizzle migrations
npm run db:migrate
```

### Step 3: Verify Tables Created

```bash
psql $DATABASE_URL -c "\dt"
```

Should show all your tables (products, invoices, users, etc.)

---

## ✅ Post-Deployment Checklist

### Immediate Tests:

```bash
✅ Site loads at https://yourdomain.com
✅ Login works
✅ Can create products
✅ Can create invoices
✅ Barcode scanning works
✅ Analytics dashboard loads
✅ Low stock alerts can be configured
✅ Mobile view works (test on phone)
✅ PDF generation works
✅ Email sending works
✅ All images load correctly
✅ Search functionality works
✅ Database connections stable
```

### Security Checks:

```bash
✅ HTTPS is enforced (no HTTP access)
✅ Rate limiting is active
✅ Strong passwords required
✅ Session timeout works
✅ CSRF protection enabled
✅ Environment variables secure (not exposed)
✅ Database credentials protected
✅ Firewall configured
```

### Performance Tests:

```bash
✅ Page load < 1 second
✅ API responses < 200ms
✅ Images load quickly
✅ Mobile performance good
✅ No console errors
```

---

## 🔍 Monitoring & Maintenance

### Set Up Monitoring

#### Option 1: UptimeRobot (Free)

1. Go to https://uptimerobot.com
2. Sign up for free account
3. Add monitor:
   - Type: HTTPS
   - URL: https://yourdomain.com
   - Interval: 5 minutes
4. Set up email alerts

#### Option 2: PM2 Monitoring (VPS only)

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### Regular Maintenance Tasks:

**Daily:**
- Check uptime status
- Review error logs: `pm2 logs volume-fashion-inventory --lines 100`
- Monitor disk space: `df -h`

**Weekly:**
- Review activity logs in app
- Check database size
- Verify backups working
- Review security logs

**Monthly:**
- Update dependencies: `npm update`
- Review performance metrics
- Check SSL certificate status: `sudo certbot certificates`
- Server updates: `sudo apt update && sudo apt upgrade`

---

## 🔐 Backup Strategy

### Database Backups (Automated with Neon)

Neon provides automatic backups, but you can also do manual backups:

```bash
# Create backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Or create a script
nano ~/backup.sh
```

Add:

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump $DATABASE_URL > ~/backups/backup_$DATE.sql
find ~/backups -name "backup_*.sql" -mtime +7 -delete  # Keep 7 days
```

Make executable and schedule:

```bash
chmod +x ~/backup.sh
crontab -e

# Add line (daily backup at 2 AM):
0 2 * * * /home/deploy/backup.sh
```

### Code Backups

Your code is backed up in GitHub. To create production backup:

```bash
cd /home/deploy/app
git add .
git commit -m "Production snapshot $(date +%Y%m%d)"
git push origin main
```

---

## 🔄 Deployment Updates

### When You Make Changes:

#### Vercel (Automatic):
```bash
git add .
git commit -m "Update feature X"
git push origin main
# Vercel automatically deploys!
```

#### VPS (Manual):
```bash
# SSH to server
ssh deploy@your_server_ip

# Navigate to app
cd /home/deploy/app

# Pull latest changes
git pull origin main

# Install any new dependencies
npm install

# Rebuild
npm run build

# Restart application
pm2 restart volume-fashion-inventory

# Check status
pm2 status
pm2 logs volume-fashion-inventory --lines 50
```

---

## 🐛 Troubleshooting

### Issue: Site not loading

**Check DNS:**
```bash
nslookup yourdomain.com
# Should show your server IP
```

**Check Nginx:**
```bash
sudo nginx -t
sudo systemctl status nginx
sudo tail -f /var/log/nginx/error.log
```

**Check Application:**
```bash
pm2 status
pm2 logs volume-fashion-inventory --lines 100
```

---

### Issue: Database connection errors

**Test connection:**
```bash
psql $DATABASE_URL -c "SELECT 1;"
```

**Check environment variables:**
```bash
pm2 env 0  # Shows environment for process 0
```

**Restart with fresh env:**
```bash
pm2 delete volume-fashion-inventory
pm2 start npm --name "volume-fashion-inventory" -- start
```

---

### Issue: SSL certificate problems

**Check certificate status:**
```bash
sudo certbot certificates
```

**Renew manually:**
```bash
sudo certbot renew --force-renewal
sudo systemctl reload nginx
```

---

### Issue: High memory usage

**Check memory:**
```bash
free -h
pm2 monit
```

**Restart application:**
```bash
pm2 restart volume-fashion-inventory
```

**If still high, increase server size or optimize code**

---

## 📞 Quick Reference

### Common Commands (VPS):

```bash
# Check application status
pm2 status

# View logs
pm2 logs volume-fashion-inventory

# Restart application
pm2 restart volume-fashion-inventory

# Check Nginx status
sudo systemctl status nginx

# Restart Nginx
sudo systemctl restart nginx

# View Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Check disk space
df -h

# Check memory
free -h

# Test database connection
psql $DATABASE_URL -c "SELECT version();"
```

---

## 🎯 Production Checklist

Before going live:

```
✅ Domain configured and SSL working
✅ All environment variables set
✅ Database migrated and tested
✅ Application building without errors
✅ All features tested in production
✅ Mobile view tested
✅ Email sending tested
✅ Backups configured
✅ Monitoring set up
✅ Firewall configured
✅ PM2 startup enabled (VPS)
✅ Documentation updated with production URLs
✅ Admin users created
✅ Test users removed
✅ Error pages customized
✅ Analytics configured
✅ Performance tested under load
✅ Security audit completed
```

---

## 🚀 You're Ready to Deploy!

Choose your path:
- **Easy & Free:** [Vercel Deployment](#option-a-vercel-deployment-recommended)
- **Full Control:** [VPS Deployment](#option-b-vps-deployment-full-control)

Both options will give you a professional production setup with your custom domain!

---

**Need help?** Each section has detailed troubleshooting steps. Follow the checklist and you'll be live in no time! 🎉
