import sqlite3
import os
import random
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), "snacks.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Products Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            name_nepali TEXT NOT NULL,
            description TEXT NOT NULL,
            price REAL NOT NULL,
            category TEXT NOT NULL,
            spicy_level INTEGER DEFAULT 1,
            is_veg INTEGER DEFAULT 1,
            image_url TEXT NOT NULL,
            rating REAL DEFAULT 4.8,
            reviews_count INTEGER DEFAULT 15,
            prep_time TEXT DEFAULT '15 mins',
            ingredients TEXT DEFAULT ''
        )
    """)

    # Orders Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            order_id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            customer_email TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            delivery_address TEXT NOT NULL,
            city TEXT NOT NULL,
            payment_method TEXT NOT NULL,
            payment_status TEXT NOT NULL,
            transaction_id TEXT NOT NULL,
            subtotal REAL NOT NULL,
            discount REAL DEFAULT 0,
            delivery_fee REAL DEFAULT 0,
            total REAL NOT NULL,
            order_status TEXT DEFAULT 'Received',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Order Items Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id TEXT NOT NULL,
            product_id INTEGER NOT NULL,
            product_name TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            price REAL NOT NULL,
            customizations TEXT DEFAULT '',
            FOREIGN KEY (order_id) REFERENCES orders (order_id)
        )
    """)

    # Contact Messages Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            subject TEXT NOT NULL,
            message TEXT NOT NULL,
            auto_reply_sent INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Reviews Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            customer_name TEXT NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Website Ratings Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS website_ratings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_name TEXT NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Seed Products if empty
    cursor.execute("SELECT COUNT(*) FROM products")
    count = cursor.fetchone()[0]

    if count == 0:
        initial_products = [
            (
                1,
                "Steamed Chicken Momo",
                "चिकेन ममो",
                "Authentic Nepali dumplings stuffed with spiced minced chicken, herbs, and served with signature red tomato chutney.",
                250.0,
                "momo",
                2,
                0,
                "assets/momo_platter.jpg",
                4.9,
                142,
                "15-20 mins",
                "Minced Chicken, Onions, Garlic, Ginger, Fresh Coriander, Nepali Momo Masala, Tomato Sesame Sauce"
            ),
            (
                2,
                "Jhol Momo Special",
                "झोल ममो",
                "Hot juicy dumplings served floating in a rich, tangy, warm sesame and roasted tomato broth.",
                280.0,
                "momo",
                3,
                0,
                "assets/momo_platter.jpg",
                5.0,
                188,
                "15-20 mins",
                "Chicken Dumplings, Roasted Sesame, Tomato Broth, Sichuan Pepper (Timur), Lime Juice, Chili Oil"
            ),
            (
                3,
                "Paneer Veg Delight Momo",
                "पनीर भेझ ममो",
                "Freshly prepared dumplings filled with soft cottage cheese, cabbage, carrot, and fresh spices.",
                230.0,
                "momo",
                1,
                1,
                "assets/momo_platter.jpg",
                4.7,
                89,
                "15 mins",
                "Paneer, Shredded Cabbage, Carrot, Spring Onion, Ginger, Garlic, Mild Achar"
            ),
            (
                4,
                "Golden Crispy Sel Roti (4 Pcs)",
                "सेल रोटी",
                "Traditional Nepali sweet ring-shaped rice donut cooked in pure ghee to golden crisp perfection.",
                120.0,
                "sweet",
                0,
                1,
                "assets/sel_roti_yomari.jpg",
                4.9,
                210,
                "10 mins",
                "Soaked Rice Flour, Sugar, Ghee, Cardamom Powder, Almond Flakes"
            ),
            (
                5,
                "Traditional Newari Yomari (2 Pcs)",
                "योमरी",
                "Iconic Newari steamed rice dough pastry stuffed with rich molten Chaku (sweet molasses) and sesame seeds.",
                180.0,
                "sweet",
                0,
                1,
                "assets/sel_roti_yomari.jpg",
                4.8,
                95,
                "15 mins",
                "Taichin Rice Flour, Molasses (Chaku), Roasted White & Black Sesame Seeds, Coconut Shavings"
            ),
            (
                6,
                "Zesty Spicy Chatpate",
                "चटपटे",
                "Nepal's favorite street food blend of crunchy puffed rice, fried noodles, boiled potatoes, chickpeas, chili & lime.",
                140.0,
                "crunchy",
                3,
                1,
                "assets/hero_banner.jpg",
                4.9,
                305,
                "5 mins",
                "Puffed Rice (Bhuja), Wai Wai Noodles, Boiled Potato, Chickpeas, Red Onion, Fresh Chili, Lemon, Mustard Oil"
            ),
            (
                7,
                "Wai Wai Sadeko Mix",
                "वाई वाई साधेको",
                "Instant dry Wai Wai noodles tossed with tangy spices, green chilis, tomatoes, and mustard oil drizzle.",
                130.0,
                "crunchy",
                2,
                1,
                "assets/hero_banner.jpg",
                4.8,
                174,
                "5 mins",
                "Wai Wai Noodles, Chopped Tomato, Onion, Green Chili, Mustard Oil, Chat Masala, Fresh Lime"
            ),
            (
                8,
                "Kathmandu Spicy Sukuti Fry",
                "खसीको सुкуटी",
                "Marinated and pan-fried dried meat strips tossed with sliced onions, fiery green chilies, and timur pepper.",
                380.0,
                "traditional",
                3,
                0,
                "assets/hero_banner.jpg",
                4.9,
                162,
                "15 mins",
                "Sun-Dried Meat, Sliced Onions, Tomatoes, Green Chilies, Sichuan Timur Pepper, Garlic, Mustard Oil"
            ),
            (
                9,
                "Newari Royal Lakhamari",
                "लाखामरी",
                "Crispy, sugary traditional ceremony pastry baked with intricate patterns and fragrant cardamom glaze.",
                160.0,
                "sweet",
                0,
                1,
                "assets/sel_roti_yomari.jpg",
                4.6,
                78,
                "10 mins",
                "Black Gram Flour, Rice Flour, Clarified Butter, Sugar Syrup, Saffron"
            ),
            (
                10,
                "Himalayan Masala Chiya (2 Cups)",
                "मसाला चिया",
                "Aromatic spiced Nepali milk tea infused with cardamom, cinnamon, clove, fresh ginger, and tea leaves.",
                90.0,
                "beverage",
                1,
                1,
                "assets/hero_banner.jpg",
                5.0,
                412,
                "10 mins",
                "Fresh Milk, Ilam Tea Leaves, Green Cardamom, Cloves, Cinnamon Bark, Cracked Black Pepper, Ginger"
            ),
            (
                11,
                "Spiced Bara with Egg (अण्डा बारा)",
                "अण्डा बारा",
                "Traditional savory black lentil pancake topped with spiced fried egg and fresh herb salsa.",
                220.0,
                "traditional",
                2,
                0,
                "assets/hero_banner.jpg",
                4.8,
                119,
                "15 mins",
                "Soaked Black Lentil Paste, Ginger, Garlic, Cumin, Topped with Fried Egg & Spicy Tomato Chutney"
            ),
            (
                12,
                "Royal Nepali Feast Combo Platter",
                "शाही स्न्याक्स प्लाटर",
                "The ultimate snack experience! Includes 6 Pcs Chicken Momo, 2 Pcs Sel Roti, Chatpate, Sukuti Fry & 2 Masala Chiya.",
                750.0,
                "combo",
                2,
                0,
                "assets/hero_banner.jpg",
                5.0,
                530,
                "20 mins",
                "Full Platter Combo: Momos + Sel Roti + Sukuti Fry + Chatpate + Masala Chiya"
            )
        ]

        cursor.executemany("""
            INSERT INTO products (id, name, name_nepali, description, price, category, spicy_level, is_veg, image_url, rating, reviews_count, prep_time, ingredients)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, initial_products)

        # Seed initial sample reviews
        sample_reviews = [
            (1, "Aayush K.", 5, "Best momos in town! The red chutney is so spicy and full of authentic flavor!"),
            (1, "Pooja Sharma", 5, "Super juicy chicken momos. Delivery was warm and fast."),
            (2, "Rohan Shrestha", 5, "The Jhol momo soup is absolutely unbelievable. Reminds me of Kathmandu street side stalls."),
            (4, "Sunita Thapa", 5, "Sel roti was warm, crispy on the outside, soft inside. Tastes like Tihar festival!"),
            (6, "Bikash Gurung", 5, "Tangy chatpate with real timur punch. Perfect evening snack!"),
            (10, "Sarah Jenkins", 5, "The Himalayan Masala Chiya is so comforting. 10/10 recommendation!")
        ]

        cursor.executemany("""
            INSERT INTO reviews (product_id, customer_name, rating, comment)
            VALUES (?, ?, ?, ?)
        """, sample_reviews)

    conn.commit()
    conn.close()

def get_all_products(category=None, search=None, spicy=None, veg=None, sort_by=None):
    conn = get_db()
    cursor = conn.cursor()
    
    query = "SELECT * FROM products WHERE 1=1"
    params = []

    if category and category != 'all':
        query += " AND category = ?"
        params.append(category)

    if search:
        query += " AND (name LIKE ? OR name_nepali LIKE ? OR description LIKE ?)"
        term = f"%{search}%"
        params.extend([term, term, term])

    if spicy is not None and spicy != '':
        query += " AND spicy_level = ?"
        params.append(int(spicy))

    if veg is not None and veg != '':
        query += " AND is_veg = ?"
        params.append(int(veg))

    if sort_by == 'price_low':
        query += " ORDER BY price ASC"
    elif sort_by == 'price_high':
        query += " ORDER BY price DESC"
    elif sort_by == 'rating':
        query += " ORDER BY rating DESC"
    elif sort_by == 'popular':
        query += " ORDER BY reviews_count DESC"
    else:
        query += " ORDER BY id ASC"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    return [dict(row) for row in rows]

def get_product_by_id(product_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def create_order(order_data):
    conn = get_db()
    cursor = conn.cursor()

    order_id = f"NSC-{random.randint(10000, 99999)}"
    
    if order_data.get('payment_method') == 'COD':
        tx_id = f"COD-{random.randint(10000, 99999)}"
        payment_status = 'Pending'
    elif order_data.get('upi_utr'):
        tx_id = f"UPI-{order_data['upi_utr']}"
        payment_status = 'Paid'
    else:
        tx_id = f"TXN-{random.randint(10000000, 99999999)}"
        payment_status = 'Paid'

    cursor.execute("""
        INSERT INTO orders (
            order_id, customer_name, customer_email, customer_phone,
            delivery_address, city, payment_method, payment_status,
            transaction_id, subtotal, discount, delivery_fee, total, order_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        order_id,
        order_data['customer_name'],
        order_data['customer_email'],
        order_data['customer_phone'],
        order_data['delivery_address'],
        order_data.get('city', 'New Delhi'),
        order_data['payment_method'],
        payment_status,
        tx_id,
        order_data['subtotal'],
        order_data.get('discount', 0),
        order_data.get('delivery_fee', 50),
        order_data['total'],
        'Received'
    ))

    items = order_data.get('items', [])
    for item in items:
        cursor.execute("""
            INSERT INTO order_items (order_id, product_id, product_name, quantity, price, customizations)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            order_id,
            item['product_id'],
            item['product_name'],
            item['quantity'],
            item['price'],
            item.get('customizations', '')
        ))

    conn.commit()
    conn.close()

    return {
        'order_id': order_id,
        'transaction_id': tx_id,
        'payment_status': payment_status,
        'order_status': 'Received',
        'estimated_delivery': '30-40 mins'
    }

def get_order_by_id(order_id):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM orders WHERE order_id = ?", (order_id.upper(),))
    order = cursor.fetchone()

    if not order:
        conn.close()
        return None

    order_dict = dict(order)

    cursor.execute("SELECT * FROM order_items WHERE order_id = ?", (order_id.upper(),))
    items = cursor.fetchall()
    order_dict['items'] = [dict(item) for item in items]

    conn.close()
    return order_dict

def save_contact_message(data):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO contact_messages (name, email, phone, subject, message, auto_reply_sent)
        VALUES (?, ?, ?, ?, ?, 1)
    """, (
        data['name'],
        data['email'],
        data.get('phone', ''),
        data['subject'],
        data['message']
    ))

    conn.commit()
    conn.close()

    return {
        "status": "success",
        "message": f"Thank you {data['name']}! Your message has been received. An online confirmation email has been dispatched to {data['email']}."
    }

def get_product_reviews(product_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC", (product_id,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

# ---------------- ADMIN / SELLER FUNCTIONS ----------------

VALID_ORDER_STATUSES = ['Received', 'Preparing', 'Out for Delivery', 'Delivered']

def get_admin_stats():
    conn = get_db()
    cursor = conn.cursor()
    stats = {}
    stats['total_orders'] = cursor.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
    stats['total_revenue'] = round(cursor.execute(
        "SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_status = 'Paid'"
    ).fetchone()[0], 2)
    stats['total_products'] = cursor.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    stats['total_messages'] = cursor.execute("SELECT COUNT(*) FROM contact_messages").fetchone()[0]
    stats['active_orders'] = cursor.execute(
        "SELECT COUNT(*) FROM orders WHERE order_status != 'Delivered'"
    ).fetchone()[0]
    conn.close()
    return stats

def get_all_orders():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders ORDER BY created_at DESC")
    orders = [dict(row) for row in cursor.fetchall()]
    for o in orders:
        cursor.execute(
            "SELECT product_name, quantity, price, customizations FROM order_items WHERE order_id = ?",
            (o['order_id'],)
        )
        o['items'] = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return orders

def update_order_status(order_id, status):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE orders SET order_status = ? WHERE order_id = ?", (status, order_id.upper()))
    updated = cursor.rowcount
    conn.commit()
    conn.close()
    return updated > 0

def insert_product(data):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO products (name, name_nepali, description, price, category,
            spicy_level, is_veg, image_url, rating, reviews_count, prep_time, ingredients)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 4.5, 0, ?, ?)
    """, (
        data['name'],
        data.get('name_nepali', data['name']),
        data.get('description', ''),
        float(data['price']),
        data['category'],
        int(data.get('spicy_level', 0)),
        int(data.get('is_veg', 1)),
        data.get('image_url', 'assets/hero_banner.jpg'),
        data.get('prep_time', '15 mins'),
        data.get('ingredients', '')
    ))
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return get_product_by_id(new_id)

def update_product(product_id, data):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM products WHERE id = ?", (product_id,))
    if not cursor.fetchone():
        conn.close()
        return None
    fields = []
    params = []
    allowed = ['name', 'name_nepali', 'description', 'price', 'category',
               'spicy_level', 'is_veg', 'image_url', 'prep_time', 'ingredients']
    for key in allowed:
        if key in data and data[key] is not None:
            fields.append(f"{key} = ?")
            params.append(data[key])
    if fields:
        params.append(product_id)
        cursor.execute(f"UPDATE products SET {', '.join(fields)} WHERE id = ?", params)
        conn.commit()
    conn.close()
    return get_product_by_id(product_id)

def delete_product(product_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reviews WHERE product_id = ?", (product_id,))
    cursor.execute("DELETE FROM products WHERE id = ?", (product_id,))
    deleted = cursor.rowcount
    conn.commit()
    conn.close()
    return deleted > 0

def get_all_messages():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM contact_messages ORDER BY created_at DESC")
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows

def add_product_review(data):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO reviews (product_id, customer_name, rating, comment)
        VALUES (?, ?, ?, ?)
    """, (
        data['product_id'],
        data['customer_name'],
        data['rating'],
        data['comment']
    ))

    # Update product rating and reviews_count
    cursor.execute("SELECT AVG(rating), COUNT(*) FROM reviews WHERE product_id = ?", (data['product_id'],))
    avg_rating, count = cursor.fetchone()

    cursor.execute("UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?", (
        round(avg_rating, 1),
        count,
        data['product_id']
    ))

    conn.commit()
    conn.close()
    return {"status": "success", "new_rating": round(avg_rating, 1), "new_count": count}

def get_website_rating_stats():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT COALESCE(AVG(rating), 0), COUNT(*) FROM website_ratings")
    avg, count = cursor.fetchone()
    conn.close()
    return {"average": round(avg, 1) if count else 0, "total": count}

def save_website_rating(data):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO website_ratings (customer_name, rating, comment)
        VALUES (?, ?, ?)
    """, (
        data['customer_name'],
        data['rating'],
        data.get('comment', '')
    ))
    conn.commit()
    conn.close()
    stats = get_website_rating_stats()
    return {"status": "success", **stats}
