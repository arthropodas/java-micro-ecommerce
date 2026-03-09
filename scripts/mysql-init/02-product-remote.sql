-- Allow product-service (and any host) to connect to productdb
CREATE USER IF NOT EXISTS 'product'@'%' IDENTIFIED BY 'productpass';
GRANT ALL PRIVILEGES ON productdb.* TO 'product'@'%';
FLUSH PRIVILEGES;
