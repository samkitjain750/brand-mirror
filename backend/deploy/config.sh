# Brand Mirror backend deployment
DEPLOY_HOST="your.server.example"
DEPLOY_USER="brand_mirror_backend"
DEPLOY_PORT="22"
DEPLOY_KEY="${HOME}/.ssh/brand_mirror_backend_deploy"
# PM2 runs from this path (brand_mirror_backend can write here; the htdocs domain dir is root-owned).
DEPLOY_PATH="htdocs/brandmirror-api-release"
APP_NAME="brand-mirror-api"
