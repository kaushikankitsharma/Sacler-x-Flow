# Dawai Bolti Hai — one-command start with Docker.
# The app is a plain static site (HTML/CSS/JS in dist/), served by nginx.
# No secret keys, no environment variables, nothing to configure.
FROM nginx:alpine
COPY dist/ /usr/share/nginx/html/
EXPOSE 80
