# Image officielle Node.js
FROM node:24-bookworm-slim

# Répertoire de travail dans le conteneur
WORKDIR /app

# Copie des fichiers de dépendances
COPY package.json package-lock.json ./

# Installation des dépendances de production
RUN npm ci --omit=dev

# Copie du code source du backend
COPY src ./src

# Configuration de l'environnement
ENV NODE_ENV=production

# Utilisation d'un utilisateur non privilégié
USER node

# Port utilisé par le serveur Express
EXPOSE 3000

# Démarrage du serveur
CMD ["npm", "start"]