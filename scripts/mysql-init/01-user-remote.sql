-- Allow user-service (and any host) to connect to userdb
CREATE USER IF NOT EXISTS 'user'@'%' IDENTIFIED BY 'userpass';
GRANT ALL PRIVILEGES ON userdb.* TO 'user'@'%';
FLUSH PRIVILEGES;
