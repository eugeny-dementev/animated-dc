FROM nginx:1.29-alpine
COPY index.html manifest.json style.css app.js movies.js stories.js ru.js /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
