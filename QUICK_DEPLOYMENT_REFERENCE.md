# ⚡ Quick Deployment Reference Card

**For:** Custom Domain Deployment  
**Time:** 15-30 minutes (Vercel) or 1-2 hours (VPS)

---

## 🎯 Choose Your Path

### Option 1: Vercel (Recommended) ⭐
```
✅ FREE
✅ Automatic SSL
✅ Auto deployments
✅ 15-30 minutes
⚡ EASIEST
```

### Option 2: VPS (Full Control)
```
💰 $5-6/month
✅ Full control
✅ Custom config
⏱️ 1-2 hours
🔧 ADVANCED
```

---

## 🚀 Vercel: 5-Step Deployment

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Production ready"
git remote add origin https://github.com/you/repo.git
git push -u origin main
```

### Step 2: Deploy on Vercel
1. Go to https://vercel.com
2. Sign in with GitHub
3. Click "Add New Project"
4. Select your repository
5. Click "Deploy"

### Step 3: Add Environment Variables
In Vercel dashboard:
```
DATABASE_URL=your-neon-db-url
SESSION_SECRET=random-32-chars
EMAIL_USER=your@email.com
EMAIL_PASS=gmail-app-password
NODE_ENV=production
```

### Step 4: Configure Domain
In Vercel → Settings → Domains:
- Add your domain
- Copy DNS records shown

### Step 5: Update DNS
At your domain registrar:
```
Type: CNAME
Name: inventory (or @)
Value: cname.vercel-dns.com
```

**Done! ✅** Site live in 5-30 minutes

---

## 🖥️ VPS: 7-Step Deployment

### Step 1: Create Server
- Provider: DigitalOcean, Linode, etc.
- OS: Ubuntu 22.04
- Size: $6/month (1GB RAM)
- Note server IP

### Step 2: Connect & Setup
```bash
ssh root@your-server-ip
apt update && apt upgrade -y
adduser deploy
usermod -aG sudo deploy
ufw allow OpenSSH && ufw allow 80 && ufw allow 443
ufw enable
```

### Step 3: Install Software
```bash
# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt install -y nodejs nginx git

# PM2
sudo npm install -g pm2
```

### Step 4: Deploy App
```bash
su - deploy
git clone https://github.com/you/repo.git app
cd app
npm install
nano .env  # Add environment variables
npm run build
pm2 start npm --name "app" -- start
pm2 save && pm2 startup
```

### Step 5: Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/inventory
```
Add:
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/inventory /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx
```

### Step 6: Point Domain
At domain registrar:
```
Type: A
Name: @ (or inventory)
Value: your-server-ip
```

### Step 7: Add SSL
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

**Done! ✅** Site live with HTTPS

---

## 🔧 Environment Variables

```bash
# Required for both methods:
DATABASE_URL=postgresql://user:pass@host:5432/db
SESSION_SECRET=openssl-rand-hex-32
CSRF_SECRET=openssl-rand-hex-32
EMAIL_USER=your@email.com
EMAIL_PASS=gmail-app-password
NODE_ENV=production
APP_URL=https://yourdomain.com

# Optional:
TWILIO_ACCOUNT_SID=your-sid
TWILIO_AUTH_TOKEN=your-token
TWILIO_PHONE_NUMBER=+1234567890
```

Generate secrets:
```bash
openssl rand -hex 32
```

---

## 📊 DNS Configuration Examples

### For Main Domain (volumefashion.com):
```
Type: A
Name: @
Value: your-ip-or-vercel-value
TTL: 300
```

### For Subdomain (inventory.volumefashion.com):
```
Type: CNAME (Vercel) or A (VPS)
Name: inventory
Value: cname.vercel-dns.com (Vercel) or your-ip (VPS)
TTL: 300
```

---

## ✅ Post-Deployment Tests

```bash
✓ Site loads: https://yourdomain.com
✓ HTTPS works (padlock icon)
✓ Login works
✓ Create product works
✓ Create invoice works
✓ Mobile view works
✓ Barcode scanning works
✓ Analytics loads
✓ Email sending works
```

---

## 🐛 Quick Troubleshooting

**Site not loading?**
```bash
# Check DNS
nslookup yourdomain.com

# VPS: Check app
pm2 status
pm2 logs

# VPS: Check Nginx
sudo systemctl status nginx
```

**Database errors?**
```bash
# Test connection
psql $DATABASE_URL -c "SELECT 1;"

# VPS: Restart app
pm2 restart app
```

**SSL issues?**
```bash
# Vercel: Automatic, wait 10-60 min
# VPS: Force renew
sudo certbot renew --force-renewal
```

---

## 🔄 Update Deployment

**Vercel:**
```bash
git add .
git commit -m "Update"
git push
# Auto-deploys!
```

**VPS:**
```bash
ssh deploy@server
cd app
git pull
npm install
npm run build
pm2 restart app
```

---

## 📞 Common Commands (VPS)

```bash
# Application
pm2 status                    # Check status
pm2 logs app                  # View logs
pm2 restart app              # Restart
pm2 monit                    # Monitor resources

# Server
df -h                        # Disk space
free -h                      # Memory
sudo systemctl restart nginx # Restart Nginx
sudo certbot certificates    # Check SSL
```

---

## 🎯 Comparison

| Feature | Vercel | VPS |
|---------|--------|-----|
| **Cost** | Free | $5-6/mo |
| **Setup Time** | 15-30 min | 1-2 hours |
| **Difficulty** | ⭐ Easy | ⭐⭐⭐⭐ Advanced |
| **Auto Deploy** | ✅ Yes | ❌ Manual |
| **SSL** | ✅ Auto | 🔧 Setup needed |
| **Scaling** | ✅ Auto | 🔧 Manual |
| **Control** | Limited | Full |
| **Maintenance** | ✅ Managed | 🔧 You manage |

**Recommendation:** Use Vercel unless you need specific VPS features.

---

## 📚 Full Guides

- **Complete Guide:** [DOMAIN_DEPLOYMENT_GUIDE.md](computer:///mnt/user-data/outputs/DOMAIN_DEPLOYMENT_GUIDE.md)
- **Vercel Details:** See Option A in full guide
- **VPS Details:** See Option B in full guide

---

## 🚀 Ready to Deploy?

1. Choose Vercel or VPS
2. Follow the steps above
3. Test everything
4. You're live! 🎉

**Estimated time:**
- Vercel: 15-30 minutes
- VPS: 1-2 hours

Good luck! 🍀
