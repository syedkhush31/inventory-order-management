-- Demo data for ShelfSync: a wholesale supplier of coffee and cafe equipment, with two months of orders.
-- All companies and people are made up. Contains no administrators and no passwords.
--
-- Run it on an EMPTY database that already has one administrator (npm run admin:create), instead of seed.sql:
-- every order and stock movement is recorded under the first administrator.
-- The data follows the app's own rules: stock is deducted when an order is confirmed and returned when a confirmed
-- order is cancelled, so opening stock + every movement = stock on hand.

-- Guard: stops with a "division by zero" error on a test database, without an administrator, or with existing products.
SELECT 1 / (CASE WHEN current_database() LIKE '%\_test' OR NOT EXISTS (SELECT 1 FROM admins)
                   OR EXISTS (SELECT 1 FROM products) THEN 0 ELSE 1 END) AS demo_guard;

INSERT INTO products (sku, name, price, stock_quantity, is_active, created_at, updated_at)
SELECT sku, name, price, opening, active, NOW() - INTERVAL '75 days' + n * INTERVAL '7 minutes', NOW() - INTERVAL '75 days' + n * INTERVAL '7 minutes'
FROM (VALUES
  (1,  'BEAN-ETH-1KG', 'Ethiopia Guji whole beans, 1 kg',      92.00, 180, 1),
  (2,  'BEAN-COL-1KG', 'Colombia Huila whole beans, 1 kg',     84.00, 220, 1),
  (3,  'BEAN-YEM-250', 'Yemen Haraz whole beans, 250 g',       68.00,  60, 1),
  (4,  'BEAN-HSE-5KG', 'House espresso blend, 5 kg',          345.00,  90, 1),
  (5,  'BEAN-DEC-1KG', 'Decaf Swiss water, 1 kg',              96.00,  44, 1),
  (6,  'MILK-OAT-12',  'Barista oat drink, case of 12',       118.00, 140, 1),
  (7,  'SYR-VAN-750',  'Vanilla syrup, 750 ml',                39.00, 130, 1),
  (8,  'SYR-HAZ-750',  'Hazelnut syrup, 750 ml',               39.00,  70, 1),
  (9,  'CUP-08-500',   'Paper cups 8 oz, box of 500',         135.00, 160, 1),
  (10, 'CUP-12-500',   'Paper cups 12 oz, box of 500',        158.00, 150, 1),
  (11, 'LID-80-1000',  'Cup lids 80 mm, box of 1,000',        110.00, 120, 1),
  (12, 'NAP-WHT-2000', 'White napkins, box of 2,000',          62.00,  85, 1),
  (13, 'FLT-V60-100',  'V60 paper filters 02, pack of 100',    24.00, 200, 1),
  (14, 'DRP-V60-CER',  'V60 ceramic dripper 02',               98.00,  40, 1),
  (15, 'KET-GN-900',   'Gooseneck kettle, 900 ml',            289.00,  26, 1),
  (16, 'GRD-ELC-64',   'Electric grinder, 64 mm burrs',      1890.00,  14, 1),
  (17, 'GRD-HND-38',   'Hand grinder, 38 mm burrs',           315.00,  22, 1),
  (18, 'ESP-1GRP',     'Espresso machine, 1 group',          8950.00,   6, 1),
  (19, 'TMP-58-STL',   'Steel tamper, 58 mm',                 145.00,  35, 1),
  (20, 'PIT-600-STL',  'Milk pitcher, 600 ml',                 79.00,  58, 1),
  (21, 'SCL-3KG-TMR',  'Coffee scale with timer, 3 kg',       199.00,  30, 1),
  (22, 'CLN-ESP-900',  'Espresso machine cleaner, 900 g',      72.00,  64, 1),
  (23, 'FLT-WTR-BWT',  'Water filter cartridge',              265.00,  18, 1),
  (24, 'MUG-250-6',    'Stoneware mugs 250 ml, set of 6',     168.00,  32, 1),
  (25, 'BEAN-HOL-1KG', 'Holiday blend 2025, 1 kg',             89.00,  12, 0)
) AS p (n, sku, name, price, opening, active)
ORDER BY n;

INSERT INTO customers (name, email, phone, address, is_active, created_at, updated_at)
SELECT name, email, phone, address, active, NOW() - INTERVAL '74 days' + n * INTERVAL '26 hours', NOW() - INTERVAL '74 days' + n * INTERVAL '26 hours'
FROM (VALUES
  (1,  'Najd Coffee Roasters',    'orders@najdcoffee.example',     '+966 11 555 0142', '18 Olaya Street, Riyadh', 1),
  (2,  'Dune & Date Cafe',        'hello@dunedate.example',        '+966 12 555 0117', '4 Corniche Road, Jeddah', 1),
  (3,  'The Reading Room Cafe',   'manager@readingroom.example',   '+966 11 555 0163', '77 King Abdullah Road, Riyadh', 1),
  (4,  'Palm Court Hotel',        'purchasing@palmcourt.example',  '+966 13 555 0190', '1 Gulf Avenue, Al Khobar', 1),
  (5,  'Little Oven Bakery',      'mona@littleoven.example',       '+966 11 555 0128', '9 Tahlia Street, Riyadh', 1),
  (6,  'Harbour Espresso Bar',    'team@harbourespresso.example',  '+966 12 555 0175', '23 Al Balad Lane, Jeddah', 1),
  (7,  'Studio North Coworking',  'ops@studionorth.example',       '+966 11 555 0109', '5 Digital City, Riyadh', 1),
  (8,  'Green Fork Kitchen',      'orders@greenfork.example',      '+966 13 555 0136', '40 Prince Turki Street, Al Khobar', 1),
  (9,  'Mountain View Lodge',     'stay@mountainview.example',     '+966 17 555 0151', '2 Al Soudah Road, Abha', 1),
  (10, 'Corner Cup',              'faisal@cornercup.example',      '+966 11 555 0184', '61 Sitteen Street, Riyadh', 1),
  (11, 'Bright Smile Clinic',     'reception@brightsmile.example', NULL,               '12 Uruba Road, Riyadh', 1),
  (12, 'Oasis Catering',          'events@oasiscatering.example',  '+966 14 555 0122', '30 Quba Road, Madinah', 1),
  (13, 'University Cafe Block C', 'cafe-c@campus.example',         '+966 11 555 0170', 'Block C, University Campus, Riyadh', 1),
  (14, 'Old Town Tea House',      'info@oldtowntea.example',       NULL,               '8 Souq Street, Dammam', 0)
) AS c (n, name, email, phone, address, active)
ORDER BY n;

-- Orders, oldest first: customer, days ago, hour, final status, was it confirmed before a cancellation, "sku x quantity" lines.
CREATE TEMP TABLE demo_orders AS
SELECT row_number() OVER (ORDER BY days_ago DESC, hour) AS id, o.*,
       date_trunc('day', NOW()) - days_ago * INTERVAL '1 day' + hour * INTERVAL '1 hour' + (days_ago * 7 % 60) * INTERVAL '1 minute' AS placed_at
FROM (VALUES
  (1,  61, 8,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:6 CUP-12-500:8 LID-80-1000:4'),
  (4,  60, 10, 'DELIVERED', TRUE,  'ESP-1GRP:1 GRD-ELC-64:1 TMP-58-STL:2 PIT-600-STL:4'),
  (3,  58, 12, 'DELIVERED', TRUE,  'BEAN-COL-1KG:12 FLT-V60-100:10 DRP-V60-CER:3'),
  (2,  57, 9,  'DELIVERED', TRUE,  'BEAN-ETH-1KG:10 MILK-OAT-12:6 SYR-VAN-750:8'),
  (14, 55, 11, 'CANCELLED', FALSE, 'MUG-250-6:4'),
  (5,  54, 8,  'DELIVERED', TRUE,  'CUP-08-500:10 NAP-WHT-2000:6'),
  (7,  52, 13, 'DELIVERED', TRUE,  'BEAN-HSE-5KG:4 MILK-OAT-12:10 CLN-ESP-900:2'),
  (6,  51, 10, 'DELIVERED', TRUE,  'GRD-ELC-64:2 SCL-3KG-TMR:2 TMP-58-STL:2'),
  (10, 49, 9,  'DELIVERED', TRUE,  'BEAN-COL-1KG:15 CUP-08-500:6 LID-80-1000:3'),
  (8,  47, 14, 'DELIVERED', TRUE,  'BEAN-DEC-1KG:8 SYR-HAZ-750:6'),
  (1,  46, 8,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:8 CUP-12-500:10 SYR-VAN-750:6'),
  (9,  44, 12, 'DELIVERED', TRUE,  'KET-GN-900:4 DRP-V60-CER:6 GRD-HND-38:3 BEAN-YEM-250:10'),
  (12, 43, 10, 'CANCELLED', TRUE,  'CUP-12-500:20 NAP-WHT-2000:10'),
  (13, 41, 9,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:6 MILK-OAT-12:12 CUP-08-500:12'),
  (2,  40, 11, 'DELIVERED', TRUE,  'BEAN-ETH-1KG:14 FLT-V60-100:20'),
  (4,  38, 13, 'DELIVERED', TRUE,  'MUG-250-6:12 BEAN-COL-1KG:18 NAP-WHT-2000:8'),
  (11, 37, 10, 'DELIVERED', TRUE,  'KET-GN-900:1 BEAN-DEC-1KG:2 MUG-250-6:1'),
  (6,  35, 9,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:7 MILK-OAT-12:10 PIT-600-STL:4'),
  (3,  34, 15, 'DELIVERED', TRUE,  'BEAN-YEM-250:8 BEAN-ETH-1KG:10 GRD-HND-38:2'),
  (10, 32, 8,  'DELIVERED', TRUE,  'CUP-08-500:10 CUP-12-500:10 LID-80-1000:8'),
  (5,  31, 12, 'DELIVERED', TRUE,  'BEAN-COL-1KG:10 SYR-VAN-750:10 SYR-HAZ-750:8'),
  (1,  29, 9,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:8 CLN-ESP-900:6 FLT-WTR-BWT:3'),
  (7,  28, 11, 'DELIVERED', TRUE,  'MILK-OAT-12:14 CUP-08-500:8'),
  (12, 26, 10, 'DELIVERED', TRUE,  'CUP-08-500:24 NAP-WHT-2000:15 LID-80-1000:12'),
  (8,  25, 14, 'CANCELLED', FALSE, 'GRD-ELC-64:1'),
  (13, 23, 9,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:8 MILK-OAT-12:16 CUP-12-500:12'),
  (9,  22, 13, 'DELIVERED', TRUE,  'BEAN-ETH-1KG:12 SCL-3KG-TMR:3 KET-GN-900:3'),
  (2,  20, 10, 'DELIVERED', TRUE,  'ESP-1GRP:1 FLT-WTR-BWT:4 CLN-ESP-900:4'),
  (6,  19, 8,  'DELIVERED', TRUE,  'BEAN-COL-1KG:20 SYR-VAN-750:12'),
  (3,  17, 11, 'DELIVERED', TRUE,  'BEAN-YEM-250:14 FLT-V60-100:30 DRP-V60-CER:8'),
  (10, 16, 9,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:6 LID-80-1000:10 CUP-12-500:14'),
  (4,  14, 12, 'DELIVERED', TRUE,  'MILK-OAT-12:18 BEAN-DEC-1KG:10 MUG-250-6:10'),
  (1,  13, 8,  'DELIVERED', TRUE,  'BEAN-HSE-5KG:10 CUP-12-500:12 SYR-HAZ-750:10'),
  (5,  11, 10, 'DELIVERED', TRUE,  'GRD-ELC-64:1 SCL-3KG-TMR:2 PIT-600-STL:6'),
  (8,  10, 13, 'DELIVERED', TRUE,  'BEAN-COL-1KG:16 NAP-WHT-2000:12'),
  (12, 9,  9,  'CANCELLED', TRUE,  'MUG-250-6:6 CUP-08-500:10'),
  (7,  7,  11, 'SHIPPED',   TRUE,  'BEAN-HSE-5KG:6 MILK-OAT-12:12 BEAN-DEC-1KG:6'),
  (6,  6,  8,  'SHIPPED',   TRUE,  'GRD-ELC-64:3 TMP-58-STL:4 CLN-ESP-900:8'),
  (13, 5,  10, 'SHIPPED',   TRUE,  'CUP-08-500:20 CUP-12-500:16 LID-80-1000:14'),
  (9,  4,  12, 'SHIPPED',   TRUE,  'BEAN-YEM-250:18 GRD-HND-38:6 KET-GN-900:6'),
  (2,  3,  9,  'CONFIRMED', TRUE,  'BEAN-ETH-1KG:24 FLT-V60-100:40 SYR-VAN-750:18'),
  (4,  3,  13, 'CONFIRMED', TRUE,  'GRD-ELC-64:2 FLT-WTR-BWT:6 SCL-3KG-TMR:4'),
  (3,  2,  10, 'CONFIRMED', TRUE,  'BEAN-COL-1KG:18 DRP-V60-CER:5'),
  (1,  2,  14, 'PENDING',   FALSE, 'BEAN-HSE-5KG:10 CUP-12-500:12 LID-80-1000:6'),
  (10, 1,  9,  'PENDING',   FALSE, 'BEAN-COL-1KG:12 MILK-OAT-12:8'),
  (11, 1,  11, 'PENDING',   FALSE, 'BEAN-DEC-1KG:2 MUG-250-6:1 PIT-600-STL:1'),
  (5,  1,  15, 'PENDING',   FALSE, 'CUP-08-500:12 NAP-WHT-2000:6 SYR-VAN-750:6')
) AS o (customer_n, days_ago, hour, status, confirmed, lines);

INSERT INTO orders (customer_id, status, created_at, updated_at)
SELECT c.id, d.status::order_status, d.placed_at,
       d.placed_at + CASE d.status WHEN 'PENDING' THEN INTERVAL '0' WHEN 'CONFIRMED' THEN INTERVAL '3 hours'
                                   WHEN 'SHIPPED' THEN INTERVAL '1 day' WHEN 'CANCELLED' THEN INTERVAL '20 hours' ELSE INTERVAL '3 days' END
FROM demo_orders d
JOIN (SELECT id, row_number() OVER (ORDER BY id) AS n FROM customers) c ON c.n = d.customer_n
ORDER BY d.id;

-- The app shows the order's number in stock records, so link every demo order to the id it really received.
ALTER TABLE demo_orders ADD COLUMN order_id BIGINT;
UPDATE demo_orders d SET order_id = o.id
FROM (SELECT id, row_number() OVER (ORDER BY id) AS n FROM orders) o WHERE o.n = d.id;

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT d.order_id, p.id, split_part(line, ':', 2)::int, p.price
FROM demo_orders d
CROSS JOIN LATERAL unnest(string_to_array(d.lines, ' ')) AS line
JOIN products p ON p.sku = split_part(line, ':', 1)
ORDER BY d.order_id, p.id;

UPDATE orders o SET total_amount = t.total, updated_at = o.updated_at + INTERVAL '1 millisecond' -- a changed time is kept as it is
FROM (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id) t
WHERE t.order_id = o.id;

-- Every step an order went through.
INSERT INTO order_status_history (order_id, from_status, to_status, changed_by_admin_id, changed_at)
SELECT d.order_id, s.from_status::order_status, s.to_status::order_status, (SELECT min(id) FROM admins), d.placed_at + s.after
FROM demo_orders d
CROSS JOIN LATERAL (VALUES
  (NULL,        'PENDING',   INTERVAL '0',        TRUE),
  ('PENDING',   'CONFIRMED', INTERVAL '3 hours',  d.confirmed),
  ('CONFIRMED', 'SHIPPED',   INTERVAL '1 day',    d.status IN ('SHIPPED', 'DELIVERED')),
  ('SHIPPED',   'DELIVERED', INTERVAL '3 days',   d.status = 'DELIVERED'),
  (CASE WHEN d.confirmed THEN 'CONFIRMED' ELSE 'PENDING' END, 'CANCELLED', INTERVAL '20 hours', d.status = 'CANCELLED')
) AS s (from_status, to_status, after, happened)
WHERE s.happened
ORDER BY d.placed_at + s.after;

-- Stock movements: deliveries and corrections entered by hand, then one deduction per confirmed line and one return
-- per cancelled line that had been confirmed.
INSERT INTO stock_adjustments (product_id, quantity_delta, reason, admin_id, order_id, movement_type, created_at)
SELECT product_id, delta, reason, (SELECT min(id) FROM admins), order_id, kind, at
FROM (
  SELECT p.id AS product_id, m.delta, m.reason, NULL::bigint AS order_id, 'MANUAL' AS kind, date_trunc('day', NOW()) - m.days_ago * INTERVAL '1 day' + INTERVAL '7 hours' AS at
  FROM (VALUES
    ('BEAN-HSE-5KG', 40, 30, 'Delivery from the roastery'),
    ('MILK-OAT-12',  60, 27, 'Supplier delivery'),
    ('CUP-08-500',   80, 27, 'Supplier delivery'),
    ('LID-80-1000',  -2, 21, 'Two boxes damaged in storage'),
    ('BEAN-ETH-1KG', 30, 18, 'Delivery from the roastery'),
    ('MUG-250-6',    -1, 15, 'One set broken while packing'),
    ('BEAN-COL-1KG', -3, 12, 'Stock count: three bags missing'),
    ('SCL-3KG-TMR',  10, 8,  'Supplier delivery'),
    ('SYR-VAN-750',  -4, 4,  'Past best-before date')
  ) AS m (sku, delta, days_ago, reason)
  JOIN products p ON p.sku = m.sku
  UNION ALL
  SELECT i.product_id, -i.quantity, 'Order #' || d.order_id || ' confirmed', d.order_id, 'ORDER_CONFIRMED', d.placed_at + INTERVAL '3 hours'
  FROM demo_orders d JOIN order_items i ON i.order_id = d.order_id WHERE d.confirmed
  UNION ALL
  SELECT i.product_id, i.quantity, 'Order #' || d.order_id || ' cancelled', d.order_id, 'ORDER_CANCELLED', d.placed_at + INTERVAL '20 hours'
  FROM demo_orders d JOIN order_items i ON i.order_id = d.order_id WHERE d.confirmed AND d.status = 'CANCELLED'
) AS moves
ORDER BY at, product_id;

UPDATE products p SET stock_quantity = p.stock_quantity + t.delta, updated_at = t.last_move
FROM (SELECT product_id, SUM(quantity_delta) AS delta, MAX(created_at) AS last_move FROM stock_adjustments GROUP BY product_id) t
WHERE t.product_id = p.id;

-- The activity log for the products and customers themselves, and the low-stock setting.
INSERT INTO audit_log (occurred_at, admin_id, event_type, entity_type, entity_id, details)
SELECT at, (SELECT min(id) FROM admins), event, entity, entity_id, details
FROM (
  SELECT created_at AS at, 'PRODUCT_CREATED' AS event, 'PRODUCT' AS entity, id AS entity_id, jsonb_build_object('price', price::text) AS details FROM products
  UNION ALL
  SELECT NOW() - INTERVAL '36 days', 'PRODUCT_DEACTIVATED', 'PRODUCT', id, NULL FROM products WHERE is_active = 0
  UNION ALL
  SELECT created_at, 'CUSTOMER_CREATED', 'CUSTOMER', id, NULL FROM customers
  UNION ALL
  SELECT NOW() - INTERVAL '50 days', 'CUSTOMER_DEACTIVATED', 'CUSTOMER', id, NULL FROM customers WHERE is_active = 0
  UNION ALL
  SELECT NOW() - INTERVAL '45 days', 'SETTINGS_UPDATED', 'SETTINGS', NULL, '{"key": "low_stock_threshold", "from": 5, "to": 12}'
) AS events
ORDER BY at;

INSERT INTO app_settings (setting_key, setting_value, updated_by_admin_id, updated_at)
VALUES ('low_stock_threshold', '12', (SELECT min(id) FROM admins), NOW() - INTERVAL '45 days');

DROP TABLE demo_orders;
