-- Allow cart-service (and any host) to connect to cartdb
CREATE USER IF NOT EXISTS 'cart'@'%' IDENTIFIED BY 'cartpass';
GRANT ALL PRIVILEGES ON cartdb.* TO 'cart'@'%';
FLUSH PRIVILEGES;
