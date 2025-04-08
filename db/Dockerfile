# vim:set ft=dockerfile:
FROM mariadb:11.4-noble

ADD plainlaw.sql /docker-entrypoint-initdb.d

ENV MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1

