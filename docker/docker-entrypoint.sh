#!/bin/sh -eux

# Load apache modules
cp -f /usr/local/apache2/conf/httpd.conf.orig /usr/local/apache2/conf/httpd.conf
sed -i \
  -e 's/^#\(Include .*httpd-vhosts.conf\)/\1/' \
  -e 's/^#\(LoadModule .*mod_logio.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_ssl.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_socache_shmcb.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_slotmem_shm.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_headers.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_proxy.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_proxy_http.so\)/\1/' \
  -e 's/^#\(LoadModule .*mod_proxy_ajp\)/\1/' \
  -e 's/^#\(LoadModule .*mod_proxy_balancer\)/\1/' \
  -e 's/^#\(LoadModule .*mod_lbmethod_byrequests\)/\1/' \
  /usr/local/apache2/conf/httpd.conf

# Switch paprika env dev, test or prod in the apache config
cp -f /usr/local/apache2/conf/extra/httpd-vhosts.conf.orig /usr/local/apache2/conf/extra/httpd-vhosts.conf
PAPRIKA_ENV=${PAPRIKA_ENV:-"prod"}
sed -i "s#/usr/local/apache2/htdocs-prod#/usr/local/apache2/htdocs-$PAPRIKA_ENV#g" /usr/local/apache2/conf/extra/httpd-vhosts.conf

exec "$@"
