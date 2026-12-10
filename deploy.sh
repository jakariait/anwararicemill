#!/bin/bash
set -e

### CONFIG ###
PROJECT_DIR="/var/www/MERNEcommerce"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"
UPLOADS_DIR="$BACKEND_DIR/uploads"
PM2_APP_NAME="MERNEcommerce"
NGINX_ROOT="$FRONTEND_DIR/dist-live"

BACKUP_DIR="/tmp/deploy_backup_$(date +%s)"
UPLOADS_BACKUP="$BACKUP_DIR/uploads"
FRONTEND_BACKUP="$BACKUP_DIR/frontend"

### ROLLBACK FUNCTION ###
rollback() {
    echo "🛑 Deployment failed — rolling back..."

    # Restore uploads
    if [ -d "$UPLOADS_BACKUP" ]; then
        rm -rf "$UPLOADS_DIR"
        mkdir -p "$BACKEND_DIR"
        cp -r "$UPLOADS_BACKUP" "$UPLOADS_DIR"
    fi

    # Restore frontend
    if [ -d "$FRONTEND_BACKUP" ]; then
        rm -rf "$NGINX_ROOT"
        cp -r "$FRONTEND_BACKUP" "$NGINX_ROOT"
    fi

    pm2 restart "$PM2_APP_NAME" || true
    sudo systemctl restart nginx || true

    echo "✅ Rollback complete"
    exit 1
}

trap rollback ERR

echo "📦 Creating backup directory..."
mkdir -p "$BACKUP_DIR"

### 1️⃣ Backup uploads ###
if [ -d "$UPLOADS_DIR" ]; then
    echo "💾 Backing up uploads..."
    cp -r "$UPLOADS_DIR" "$UPLOADS_BACKUP"
fi

### 2️⃣ Backup frontend ###
if [ -d "$NGINX_ROOT" ]; then
    echo "💾 Backing up frontend..."
    cp -r "$NGINX_ROOT" "$FRONTEND_BACKUP"
fi

### 3️⃣ Pull latest code ###
echo "🔄 Pulling latest code..."
cd "$PROJECT_DIR"
git fetch origin main
git reset --hard origin/main

### 4️⃣ Restore uploads ###
if [ -d "$UPLOADS_BACKUP" ]; then
    echo "♻️ Restoring uploads..."
    mkdir -p "$UPLOADS_DIR"
    cp -r "$UPLOADS_BACKUP/"* "$UPLOADS_DIR/"
fi

### 5️⃣ Backend ###
echo "📦 Installing backend dependencies..."
cd "$BACKEND_DIR"
npm install
pm2 restart "$PM2_APP_NAME" || pm2 start index.js --name "$PM2_APP_NAME"

### 6️⃣ Frontend ###
echo "📦 Installing frontend dependencies..."
cd "$FRONTEND_DIR"
npm install

echo "🛠️ Building frontend..."
npm run build

echo "🚀 Deploying frontend..."
sudo rm -rf "$NGINX_ROOT"
sudo mkdir -p "$NGINX_ROOT"
sudo cp -r dist/* "$NGINX_ROOT/"

sudo chown -R www-data:www-data "$NGINX_ROOT"
sudo find "$NGINX_ROOT" -type d -exec chmod 755 {} \;
sudo find "$NGINX_ROOT" -type f -exec chmod 644 {} \;

### 7️⃣ Nginx ###
sudo nginx -t
sudo systemctl restart nginx

### 8️⃣ Cleanup ###
rm -rf "$BACKUP_DIR"

echo "✅ Deployment successful — no rollback needed!"
