module.exports = {
  apps: [
    {
      name: 'base-api',
      cwd: __dirname,
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      restart_delay: 2000,
      kill_timeout: 5000,
      listen_timeout: 10000,
      merge_logs: true,
      time: true,
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
