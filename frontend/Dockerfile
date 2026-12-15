# Image officielle Nginx
FROM nginx:stable-alpine

# Suppression des fichiers par défaut de Nginx
RUN rm -rf /usr/share/nginx/html/*

# Copie des fichiers de l'application
COPY *.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
COPY libs/ /usr/share/nginx/html/libs/

# Copie de la configuration Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Port HTTP
EXPOSE 80

# Démarrage de Nginx
CMD ["nginx", "-g", "daemon off;"]