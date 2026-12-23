/** @type {import('pm2').StartOptions} */
module.exports = {
  apps: [
    {
      name: 'brand-mirror-api',
      script: 'server.js',
      cwd: './',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
