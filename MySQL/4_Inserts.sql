-- 👤 Customers
INSERT INTO Customers (full_name, gender, email, phone, address, password_hash) VALUES
('Alice Johnson', 'Female', 'alice.johnson@gmail.com', '+1234567890', '123 Main St', '$2b$10$qErCTQ/efi9P8ANm.lduveCBZMRzZ98eiFbfCu1KiDv34gXspVRTS'), -- password: user
('Bob Smith', 'Male', 'bob.smith@example.com', '+1122334455', '456 Elm St', '$2b$10$qErCTQ/efi9P8ANm.lduveCBZMRzZ98eiFbfCu1KiDv34gXspVRTS'),
('Carol White', 'Female', 'carol.white@example.com', '+2233445566', '789 Oak St', '$2b$10$qErCTQ/efi9P8ANm.lduveCBZMRzZ98eiFbfCu1KiDv34gXspVRTS');

-- 👨‍💼 Employees
INSERT INTO Employees (full_name, role, hire_date, email, password_hash) VALUES
('Rock Brown', 'Admin', '2025-03-01', 'rock@store.com', '$2b$10$XEtLx7yc/MFZcVhtYDH7rOZsvC8WV2cxj/ykDGHC8ACvADVG2b16C'), -- password: admin
('Lena Chan', 'Admin', '2025-04-10', 'lena@store.com', '$2b$10$XEtLx7yc/MFZcVhtYDH7rOZsvC8WV2cxj/ykDGHC8ACvADVG2b16C');

-- 👕 Products (photos are in Frontend/public/products)
INSERT INTO Products (product_name, category, image_url, description) VALUES
('Classic Polo', 'Men', '/products/classic-polo.jpg', 'Soft cotton polo with a striped collar'),
('Contrast Collar Polo', 'Men', '/products/contrast-collar-polo.jpg', 'Polo shirt with a contrast line on the collar'),
('Everyday Polo', 'Men', '/products/everyday-polo.jpg', 'Simple polo for work or weekends'),
('Black Slim Trousers', 'Men', '/products/black-slim-trousers.jpg', 'Slim black trousers that end at the ankle'),
('Beige Tailored Trousers', 'Men', '/products/beige-tailored-trousers.jpg', 'Light tailored trousers with a pressed crease'),
('Light Blue Trousers', 'Men', '/products/light-blue-trousers.jpg', 'Slim light blue trousers for warm days'),
('Gray Tailored Trousers', 'Men', '/products/gray-tailored-trousers.jpg', 'Warm gray tailored trousers with a pressed crease'),
('Blue Tailored Trousers', 'Men', '/products/blue-tailored-trousers.jpg', 'Deep blue tailored trousers with a pressed crease'),
('Olive Tailored Trousers', 'Men', '/products/olive-tailored-trousers.jpg', 'Olive tailored trousers with a pressed crease'),
('Black Tailored Trousers', 'Men', '/products/black-tailored-trousers.jpg', 'Black tailored trousers for formal days');

-- 🎨 Product Variants (use CSS color names: the shop shows them as color buttons)
INSERT INTO Product_Variants (product_id, size, color, stock, price) VALUES
(1, 'M', 'Navy', 50, 19.99),
(1, 'L', 'White', 30, 19.99),
(1, 'M', 'Maroon', 20, 19.99),
(2, 'M', 'Black', 40, 21.99),
(2, 'L', 'Beige', 0, 21.99), -- sold out, for the zero-stock report
(2, 'XL', 'Olive', 18, 21.99),
(3, 'S', 'Blue', 25, 24.99),
(3, 'M', 'White', 35, 24.99),
(3, 'L', 'Gray', 22, 24.99),
(4, 'M', 'Black', 20, 34.99),
(4, 'L', 'Black', 15, 34.99),
(5, 'M', 'Beige', 18, 32.99),
(5, 'L', 'Beige', 12, 32.99),
(6, 'S', 'LightBlue', 10, 29.99),
(6, 'M', 'LightBlue', 16, 29.99),
(7, 'M', 'Gray', 14, 32.99),
(7, 'XL', 'Gray', 8, 32.99),
(8, 'M', 'Blue', 20, 32.99),
(8, 'L', 'Blue', 9, 32.99),
(9, 'M', 'Olive', 13, 32.99),
(9, 'L', 'Olive', 11, 32.99),
(10, 'M', 'Black', 24, 32.99),
(10, 'L', 'Black', 17, 32.99);

-- 🚚 Suppliers
INSERT INTO Suppliers (supplier_name, contact_name, email, contact_phone, address) VALUES
('Textile Co', 'Mary Lee', 'contact@textileco.com', '+1234567890', '789 Industrial St');

-- 🧾 Inventory (one row per variant, matching its stock)
INSERT INTO Inventory (product_id, variant_id, supplier_id, employee_id, quantity, last_updated)
SELECT product_id, variant_id, 1, 1, stock, '2025-07-14' FROM Product_Variants;

-- 🛒 Orders (customer_id 1 → 4 orders; customer_id 2 → 2 orders)
INSERT INTO Orders (customer_id, employee_id, order_date, total_amount, status) VALUES
(1, 1, '2025-07-01 10:00:00', 39.98, 'Confirmed'),
(1, 1, '2025-07-02 11:00:00', 34.99, 'Confirmed'),
(1, 2, '2025-07-03 12:00:00', 29.99, 'Confirmed'),
(1, 2, '2025-07-05 13:00:00', 69.98, 'Confirmed'),
(2, 1, '2025-07-06 15:00:00', 54.98, 'Confirmed'),
(2, 2, '2025-07-07 16:00:00', 32.99, 'Pending');

-- 🧾 Order Items
INSERT INTO Order_Items (order_id, variant_id, product_id, quantity, unit_price) VALUES
(1, 1, 1, 2, 19.99),
(2, 10, 4, 1, 34.99),
(3, 14, 6, 1, 29.99),
(4, 11, 4, 2, 34.99),
(5, 22, 10, 1, 32.99),
(5, 4, 2, 1, 21.99),
(6, 12, 5, 1, 32.99);

-- 💳 Payments (including failed payment)
INSERT INTO Payments (order_id, employee_id, payment_method, amount, status, payment_date) VALUES
(1, 1, 'Credit Card', 39.98, 'Paid', '2025-07-01'),
(2, 1, 'PayPal', 34.99, 'Paid', '2025-07-02'),
(3, 2, 'Cash', 29.99, 'Paid', '2025-07-03'),
(4, 2, 'Credit Card', 69.98, 'Failed', '2025-07-05'),
(5, 1, 'Bank Transfer', 54.98, 'Paid', '2025-07-06'),
(6, 2, 'Cash', 32.99, 'Pending', '2025-07-07');
