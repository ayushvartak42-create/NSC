from flask import Flask, request, jsonify
from flask_cors import CORS
import database
import os
import random
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)  # Enable cross-origin requests for frontend interaction

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'frontend', 'assets')
ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

# Initialize SQLite database schema and seed default snacks
database.init_db()

@app.route('/api/admin/upload', methods=['POST'])
def admin_upload_image():
    if 'image' not in request.files:
        return jsonify({"status": "error", "message": "No image file received"}), 400
    file = request.files['image']
    if not file or file.filename == '':
        return jsonify({"status": "error", "message": "Empty filename"}), 400
    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        return jsonify({"status": "error", "message": "Allowed types: png, jpg, jpeg, gif, webp"}), 400

    filename = f"upload_{random.randint(100000, 999999)}_{secure_filename(file.filename)}"
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    file.save(os.path.join(UPLOAD_FOLDER, filename))
    return jsonify({"status": "success", "image_url": f"assets/{filename}"}), 201

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        "status": "healthy",
        "app": "Nepali Snacks Corner API",
        "version": "1.0.0"
    }), 200

@app.route('/api/products', methods=['GET'])
def get_products():
    category = request.args.get('category')
    search = request.args.get('search')
    spicy = request.args.get('spicy')
    veg = request.args.get('veg')
    sort_by = request.args.get('sort_by')

    products = database.get_all_products(
        category=category,
        search=search,
        spicy=spicy,
        veg=veg,
        sort_by=sort_by
    )
    return jsonify({"status": "success", "count": len(products), "products": products}), 200

@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_product(product_id):
    product = database.get_product_by_id(product_id)
    if not product:
        return jsonify({"status": "error", "message": "Product not found"}), 404
    
    reviews = database.get_product_reviews(product_id)
    product['reviews'] = reviews
    return jsonify({"status": "success", "product": product}), 200

@app.route('/api/orders', methods=['POST'])
def place_order():
    data = request.get_json()
    if not data or 'customer_name' not in data or 'items' not in data or len(data['items']) == 0:
        return jsonify({"status": "error", "message": "Invalid order details provided"}), 400

    order_response = database.create_order(data)
    return jsonify({
        "status": "success",
        "message": "Order placed successfully! Online payment confirmed.",
        "order": order_response
    }), 201

@app.route('/api/orders/<order_id>', methods=['GET'])
def track_order(order_id):
    order = database.get_order_by_id(order_id)
    if not order:
        return jsonify({"status": "error", "message": "Order ID not found. Please check your order code."}), 404
    return jsonify({"status": "success", "order": order}), 200

@app.route('/api/contact', methods=['POST'])
def contact_submit():
    data = request.get_json()
    required = ['name', 'email', 'subject', 'message']
    if not data or any(field not in data or not data[field] for field in required):
        return jsonify({"status": "error", "message": "Please fill out all required contact fields."}), 400

    res = database.save_contact_message(data)
    return jsonify(res), 200

@app.route('/api/reviews/<int:product_id>', methods=['GET'])
def get_reviews(product_id):
    reviews = database.get_product_reviews(product_id)
    return jsonify({"status": "success", "reviews": reviews}), 200

@app.route('/api/reviews', methods=['POST'])
def post_review():
    data = request.get_json()
    required = ['product_id', 'customer_name', 'rating', 'comment', 'order_id']
    if not data or any(field not in data for field in required):
        return jsonify({"status": "error", "message": "Please provide product_id, name, rating, comment, and your Order ID."}), 400

    # Verified-purchase check: reviewer must have ordered this exact product
    order_id = str(data['order_id']).strip()
    order = database.get_order_by_id(order_id) if order_id else None
    if not order:
        return jsonify({"status": "error", "message": "Order ID not found. Reviews are only for customers who ordered this item."}), 404

    ordered_product_ids = {item['product_id'] for item in order.get('items', [])}
    if data['product_id'] not in ordered_product_ids:
        return jsonify({"status": "error", "message": "You can only review items that were part of this order. Verified purchase required."}), 403

    try:
        rating = int(data['rating'])
    except (TypeError, ValueError):
        return jsonify({"status": "error", "message": "Rating must be a number."}), 400
    if not 1 <= rating <= 5:
        return jsonify({"status": "error", "message": "Rating must be between 1 and 5 stars."}), 400
    if not str(data['customer_name']).strip() or not str(data['comment']).strip():
        return jsonify({"status": "error", "message": "Name and comment cannot be empty."}), 400
    if not database.get_product_by_id(data['product_id']):
        return jsonify({"status": "error", "message": "Product not found."}), 404

    data['rating'] = rating
    res = database.add_product_review(data)
    return jsonify(res), 201

@app.route('/api/website-rating', methods=['GET'])
def website_rating_get():
    return jsonify({"status": "success", "stats": database.get_website_rating_stats()}), 200

@app.route('/api/website-rating', methods=['POST'])
def website_rating_post():
    data = request.get_json()
    if not data or not str(data.get('customer_name', '')).strip():
        return jsonify({"status": "error", "message": "Please tell us your name."}), 400

    try:
        rating = int(data.get('rating'))
    except (TypeError, ValueError):
        return jsonify({"status": "error", "message": "Rating must be a number."}), 400
    if not 1 <= rating <= 5:
        return jsonify({"status": "error", "message": "Rating must be between 1 and 5 stars."}), 400

    data['rating'] = rating
    res = database.save_website_rating(data)
    return jsonify(res), 201

# ---------------- ADMIN / SELLER ENDPOINTS ----------------

@app.route('/api/admin/stats', methods=['GET'])
def admin_stats():
    return jsonify({"status": "success", "stats": database.get_admin_stats()}), 200

@app.route('/api/admin/orders', methods=['GET'])
def admin_orders():
    orders = database.get_all_orders()
    return jsonify({"status": "success", "count": len(orders), "orders": orders}), 200

@app.route('/api/orders/<order_id>/status', methods=['PATCH'])
def set_order_status(order_id):
    data = request.get_json()
    status = (data or {}).get('status')
    if status not in database.VALID_ORDER_STATUSES:
        return jsonify({"status": "error", "message": f"Status must be one of: {', '.join(database.VALID_ORDER_STATUSES)}"}), 400
    if not database.update_order_status(order_id, status):
        return jsonify({"status": "error", "message": "Order ID not found"}), 404
    return jsonify({"status": "success", "order_id": order_id.upper(), "new_status": status}), 200

@app.route('/api/products', methods=['POST'])
def admin_add_product():
    data = request.get_json()
    if not data or not data.get('name') or data.get('price') is None or not data.get('category'):
        return jsonify({"status": "error", "message": "name, price and category are required"}), 400
    product = database.insert_product(data)
    return jsonify({"status": "success", "message": "Product added to menu", "product": product}), 201

@app.route('/api/products/<int:product_id>', methods=['PUT'])
def admin_edit_product(product_id):
    data = request.get_json()
    if not data:
        return jsonify({"status": "error", "message": "No update data provided"}), 400
    product = database.update_product(product_id, data)
    if not product:
        return jsonify({"status": "error", "message": "Product not found"}), 404
    return jsonify({"status": "success", "message": "Product updated", "product": product}), 200

@app.route('/api/products/<int:product_id>', methods=['DELETE'])
def admin_delete_product(product_id):
    if not database.delete_product(product_id):
        return jsonify({"status": "error", "message": "Product not found"}), 404
    return jsonify({"status": "success", "message": "Product removed from menu"}), 200

@app.route('/api/admin/messages', methods=['GET'])
def admin_messages():
    messages = database.get_all_messages()
    return jsonify({"status": "success", "count": len(messages), "messages": messages}), 200

if __name__ == '__main__':
    print("Starting Nepali Snacks Corner API Server on http://127.0.0.1:5000 ...")
    app.run(host='0.0.0.0', port=5000, debug=True)
