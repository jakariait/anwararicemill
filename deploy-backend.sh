#!/bin/bash
set -e

### CONFIG ###
PROJECT_DIR="/var/www/anwararicemill"
BACKEND_DIR="$PROJECT_DIR/backend"
UPLOADS_DIR="$BACKEND_DIR/uploads"
PM2_APP_NAME="anwararicemill"

BACKUP_DIR="/tmp/deploy_backend_backup_$(date +%s)"
UPLOADS_BACKUP="$BACKUP_DIR/uploads"

### ROLLBACK FUNCTION ###
rollback() {
    echo "Deployment failed, rolling back..."

    if [ -d "$UPLOADS_BACKUP" ]; then
        rm -rf "$UPLOADS_DIR"
        mkdir -p "$BACKEND_DIR"
        cp -r "$UPLOADS_BACKUP" "$UPLOADS_DIR"
    fi

    pm2 restart "$PM2_APP_NAME" || true

    echo "Rollback complete"
    exit 1
}

trap rollback ERR

echo "Creating backup directory..."
mkdir -p "$BACKUP_DIR"

### 1. Backup uploads ###
if [ -d "$UPLOADS_DIR" ]; then
    echo "Backing up uploads..."
    cp -r "$UPLOADS_DIR" "$UPLOADS_BACKUP"
fi

### 2. Pull latest code ###
echo "Pulling latest code..."
cd "$PROJECT_DIR"
git fetch origin main
git reset --hard origin/main

### 3. Restore uploads ###
if [ -d "$UPLOADS_BACKUP" ]; then
    echo "Restoring uploads..."
    mkdir -p "$UPLOADS_DIR"
    cp -r "$UPLOADS_BACKUP/"* "$UPLOADS_DIR/"
fi

### 4. Backend ###
echo "Installing backend dependencies..."
cd "$BACKEND_DIR"
npm install

echo "Restarting backend..."
pm2 restart "$PM2_APP_NAME" || pm2 start index.js --name "$PM2_APP_NAME"
pm2 save

### 5. Cleanup ###
rm -rf "$BACKUP_DIR"

echo "Backend deployment successful"
