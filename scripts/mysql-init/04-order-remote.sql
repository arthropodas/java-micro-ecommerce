-- Allow order-service (and any host) to connect to orderdb
CREATE USER IF NOT EXISTS 'order'@'%' IDENTIFIED BY 'orderpass';
GRANT ALL PRIVILEGES ON orderdb.* TO 'order'@'%';
FLUSH PRIVILEGES;
