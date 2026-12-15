# Déploiement sur Ubuntu avec PM2

L'API (port 3001) et le site (port 8081) tournent en permanence, redémarrés
automatiquement en cas de crash et au boot du serveur.

## Sur le PC
```powershell
npm run build:node        # génère .output/
```

## Envoi (FileZilla) dans /home/ubuntu/testApi
- `.output/`
- `server/` (sans `node_modules`)
- `deploy/ecosystem.config.js`

## Sur le serveur (une seule fois)
```bash
sudo npm install -g pm2
cd /home/ubuntu/testApi
cp server/.env.example server/.env && nano server/.env   # DB_NAME, DB_PASSWORD
```

## Sur le serveur (à chaque mise à jour)
```bash
cd /home/ubuntu/testApi
pm2 start deploy/ecosystem.config.js     # la première fois
pm2 restart meuse-api meuse-web          # les fois suivantes
pm2 save                                 # après un start ou un changement
pm2 startup                              # une seule fois : commande sudo affichée à copier-coller
```

Ouvrir `http://IP_DU_SERVEUR:8081/poilus`. L'API tourne sur le port 3001.

## Commandes utiles
```bash
pm2 status                    # état des deux process
pm2 logs meuse-api            # logs de l'API (Ctrl+C pour sortir)
pm2 logs meuse-web            # logs du site
pm2 monit                     # CPU / mémoire en direct
```

- Logs fichiers : `logs/api-*.log` et `logs/web-*.log` dans `/home/ubuntu/testApi`.
- Pare-feu : `sudo ufw allow 8081` et `sudo ufw allow 3001` si besoin (à refermer après).
- Test API : `curl http://127.0.0.1:3001/health`
- Ports : si l'API change de port, rebuild avec `$env:VITE_POILUS_API_URL="http://IP:PORT"`.
- `start.sh` reste disponible en secours (test manuel sans PM2).
