-- Allow payment-service (and any host) to connect to paymentdb
CREATE USER IF NOT EXISTS 'payment'@'%' IDENTIFIED BY 'paymentpass';
GRANT ALL PRIVILEGES ON paymentdb.* TO 'payment'@'%';
FLUSH PRIVILEGES;
