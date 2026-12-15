// PM2 : lance l'API (port 3001) et le site (port 8081) en permanence.
// Placer dans /home/ubuntu/testApi/deploy (à côté de server/ et .output/).
// Usage :
//   pm2 start ecosystem.config.js
//   pm2 save          # mémorise la liste de process
//   pm2 startup       # commande sudo à copier-coller : relance PM2 au boot
const path = require("path");

const root = path.join(__dirname, "..");

module.exports = {
  apps: [
    {
      name: "meuse-api",
      cwd: path.join(root, "server"),
      script: "server.js",
      env: { NODE_ENV: "production", PORT: 3001 },
      max_memory_restart: "300M",
      out_file: path.join(root, "logs", "api-out.log"),
      error_file: path.join(root, "logs", "api-error.log"),
      time: true,
    },
    {
      name: "meuse-web",
      cwd: path.join(root, ".output", "server"),
      script: "index.mjs",
      env: { NODE_ENV: "production", PORT: 8081 },
      max_memory_restart: "300M",
      out_file: path.join(root, "logs", "web-out.log"),
      error_file: path.join(root, "logs", "web-error.log"),
      time: true,
    },
  ],
};
