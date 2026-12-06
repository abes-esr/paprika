# build the app for dev
# (with sourcemap and without minification)
FROM node:24-slim AS build-for-dev
WORKDIR /app/build-for-dev/
COPY ./package.json ./package-lock.json /app/build-for-dev/
RUN npm ci
COPY . /app/build-for-dev/
RUN npm run build-dev

# build the app for test
# (with sourcemap and without minification)
FROM node:24-slim AS build-for-test
WORKDIR /app/build-for-test/
COPY ./package.json ./package-lock.json /app/build-for-test/
RUN npm ci
COPY . /app/build-for-test/
RUN npm run build-test

# build the app for prod
# (minification & no sourcemap)
FROM node:24-slim AS build-for-prod
WORKDIR /app/build-for-prod/
COPY ./package.json ./package-lock.json /app/build-for-prod/
RUN npm ci
COPY . /app/build-for-prod/
RUN npm run build-prod

# -------------------

# use the apache server to serve the built stuff
FROM httpd:2.4

# to help docker debugging
ENV DEBIAN_FRONTEND noninteractive
RUN apt-get -y update && apt-get -y install vim curl apache2-utils

COPY --from=build-for-dev  /app/build-for-dev/dist-dev   /usr/local/apache2/htdocs-dev
COPY --from=build-for-test /app/build-for-test/dist-test /usr/local/apache2/htdocs-test
COPY --from=build-for-prod /app/build-for-prod/dist-prod /usr/local/apache2/htdocs-prod
COPY ./docker/httpd-vhosts.conf /usr/local/apache2/conf/extra/httpd-vhosts.conf.orig

# adds a customized entrypoint in order to "dynamically" inject httpd modules
RUN cp -f /usr/local/apache2/conf/httpd.conf /usr/local/apache2/conf/httpd.conf.orig
COPY ./docker/docker-entrypoint.sh /
ENTRYPOINT ["/docker-entrypoint.sh"]

CMD ["httpd-foreground"]
EXPOSE 80
