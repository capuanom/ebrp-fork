# Use the mariadb image
FROM mariadb

# Ensure mysql client is available
RUN ln -s /usr/bin/mariadb /usr/bin/mysql || true

# Copy all the files in the docker-entrypoint-initdb.d inside the container 
# which will run automatically when the sql server will start
COPY ./scripts/setup.sql /docker-entrypoint-initdb.d/