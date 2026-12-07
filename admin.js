/* ==========================================================================
   NEPALI SNACKS CORNER - SELLER ADMIN DASHBOARD LOGIC
   ========================================================================== */

const API_BASE_URL = 'http://127.0.0.1:5000/api';
const ADMIN_PIN = '1234'; // Change your seller PIN here

let allProducts = [];
let allOrders = [];
let currentView = 'dashboard';

// INIT
document.addEventListener('DOMContentLoaded', () => {
    setupAdminEventListeners();
    const unlocked = sessionStorage.getItem('nsc_admin_ok') === '1';
    if (unlocked) unlockAdmin();
});

function unlockAdmin() {
    document.getElementById('adminLoginOverlay').classList.remove('active');
    document.getElementById('adminLayout').hidden = false;
    refreshAll();
}

function setupAdminEventListeners() {
    // Login
    document.getElementById('adminLoginBtn').addEventListener('click', handleAdminLogin);
    document.getElementById('adminPin').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleAdminLogin();
    });

    // Sidebar navigation
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Products
    document.getElementById('addProductBtn').addEventListener('click', () => openProductModal(null));
    document.getElementById('closeProductEditModalBtn').addEventListener('click', closeProductModal);
    document.getElementById('saveProductBtn').addEventListener('click', handleSaveProduct);
    document.getElementById('productSearchInput').addEventListener('input', renderProductsTable);

    // Orders filter
    document.getElementById('orderStatusFilter').addEventListener('change', renderOrdersList);

    // Order items modal
    document.getElementById('closeOrderItemsModalBtn').addEventListener('click', () => {
        document.getElementById('orderItemsModal').classList.remove('active');
    });

    // Image upload preview
    document.getElementById('peImageFile').addEventListener('change', (e) => {
        const file = e.target.files[0];
        const preview = document.getElementById('peImagePreview');
        const hint = document.getElementById('peImageHint');
        if (file) {
            preview.src = URL.createObjectURL(file);
            preview.hidden = false;
            hint.innerHTML = `<i class="fa-solid fa-check text-success"></i> <strong>${file.name}</strong> selected — it will be uploaded when you click Save.`;
        } else {
            preview.hidden = true;
            hint.textContent = 'Choose a stock image or upload your own photo (png/jpg/webp/gif).';
        }
    });
}

function handleAdminLogin() {
    const pin = document.getElementById('adminPin').value.trim();
    if (pin === ADMIN_PIN) {
        sessionStorage.setItem('nsc_admin_ok', '1');
        unlockAdmin();
        showToast('Welcome back, Seller!', 'success');
    } else {
        showToast('Incorrect admin PIN.', 'error');
    }
}

function switchView(view) {
    currentView = view;
    document.querySelectorAll('.admin-nav-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.view === view));

    ['dashboard', 'products', 'orders', 'messages'].forEach(v => {
        document.getElementById(`view-${v}`).hidden = v !== view;
    });

    const titles = {
        dashboard: '<i class="fa-solid fa-chart-line text-crimson"></i> Dashboard Overview',
        products: '<i class="fa-solid fa-bowl-food text-crimson"></i> Menu Manager',
        orders: '<i class="fa-solid fa-truck-fast text-crimson"></i> Order Management',
        messages: '<i class="fa-solid fa-inbox text-crimson"></i> Customer Inbox'
    };
    document.getElementById('viewTitle').innerHTML = titles[view];
}

async function refreshAll() {
    try {
        const [statsRes, productsRes, ordersRes, msgsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/admin/stats`),
            fetch(`${API_BASE_URL}/products`),
            fetch(`${API_BASE_URL}/admin/orders`),
            fetch(`${API_BASE_URL}/admin/messages`)
        ]);
        const stats = await statsRes.json();
        const products = await productsRes.json();
        const orders = await ordersRes.json();
        const messages = await msgsRes.json();

        if (stats.status === 'success') renderStats(stats.stats);
        if (products.status === 'success') { allProducts = products.products; }
        if (orders.status === 'success') { allOrders = orders.orders; }
        window.allMessages = messages.status === 'success' ? messages.messages : [];

        renderRecentOrders();
        renderProductsTable();
        renderOrdersList();
        renderMessages();

        document.getElementById('activeOrdersPill').textContent =
            allOrders.filter(o => o.order_status !== 'Delivered').length;
        document.getElementById('messagesPill').textContent = window.allMessages.length;
    } catch (err) {
        showToast('Cannot reach backend API. Is Flask running?', 'error');
    }
}

// STATS
function renderStats(s) {
    document.getElementById('statOrders').textContent = s.total_orders;
    document.getElementById('statRevenue').textContent = `₹${Number(s.total_revenue).toFixed(0)}`;
    document.getElementById('statProducts').textContent = s.total_products;
    document.getElementById('statActive').textContent = s.active_orders;
    document.getElementById('statMessages').textContent = s.total_messages;
}

function statusChipClass(status) {
    return {
        'Received': 'st-received',
        'Preparing': 'st-preparing',
        'Out for Delivery': 'st-out',
        'Delivered': 'st-delivered'
    }[status] || 'st-received';
}

function fmtDate(ts) {
    if (!ts) return '';
    return new Date(ts.replace(' ', 'T')).toLocaleString([], {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
}

// RECENT ORDERS (dashboard)
function renderRecentOrders() {
    const tbody = document.querySelector('#recentOrdersTable tbody');
    const recent = allOrders.slice(0, 6);
    if (recent.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No orders yet.</td></tr>`;
        return;
    }
    tbody.innerHTML = recent.map(o => `
        <tr>
            <td><strong>${o.order_id}</strong></td>
            <td>${o.customer_name}</td>
            <td>₹${o.total}</td>
            <td><span class="status-chip ${statusChipClass(o.order_status)}">${o.order_status}</span></td>
        </tr>
    `).join('');
}

// PRODUCTS TABLE
function renderProductsTable() {
    const term = (document.getElementById('productSearchInput').value || '').toLowerCase();
    const tbody = document.querySelector('#productsTable tbody');
    const list = allProducts.filter(p =>
        p.name.toLowerCase().includes(term) || p.category.includes(term));

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No menu items found.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(p => `
        <tr>
            <td>#${p.id}</td>
            <td><img src="${p.image_url}" class="table-img" alt="">
                <div style="display:inline-block;vertical-align:middle;">
                    <strong>${p.name}</strong><br>
                    <small style="color:var(--primary-crimson);">${p.name_nepali}</small>
                </div>
            </td>
            <td>${p.category}</td>
            <td><strong>₹${p.price}</strong></td>
            <td><i class="fa-solid fa-star text-gold"></i> ${p.rating}</td>
            <td>${p.is_veg ? '<span class="badge badge-veg">Veg</span>' : '<span class="badge badge-nonveg">Non-Veg</span>'}</td>
            <td>
                <button class="action-btn" title="Edit" onclick="openProductModalById(${p.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="action-btn danger" title="Delete" onclick="handleDeleteProduct(${p.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

// PRODUCT ADD / EDIT MODAL
function openProductModalById(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (product) openProductModal(product);
}

function openProductModal(product) {
    const heading = document.getElementById('productModalHeading');
    const fileInput = document.getElementById('peImageFile');
    const preview = document.getElementById('peImagePreview');
    const hint = document.getElementById('peImageHint');
    fileInput.value = '';
    preview.hidden = true;
    hint.textContent = 'Choose a stock image or upload your own photo (png/jpg/webp/gif).';
    if (product) {
        heading.innerHTML = `<i class="fa-solid fa-pen text-crimson"></i> Edit Item #${product.id}`;
        peId.value = product.id;
        peName.value = product.name;
        peNameNp.value = product.name_nepali || '';
        pePrice.value = product.price;
        peCategory.value = product.category;
        peSpicy.value = product.spicy_level;
        peVeg.value = String(product.is_veg);
        peDesc.value = product.description || '';
        peIngredients.value = product.ingredients || '';
        pePrep.value = product.prep_time || '';
        const imgVal = product.image_url || 'assets/hero_banner.jpg';
        if (![...document.getElementById('peImage').options].some(o => o.value === imgVal)) {
            const opt = document.createElement('option');
            opt.value = imgVal;
            opt.textContent = 'Current photo';
            document.getElementById('peImage').appendChild(opt);
        }
        peImage.value = imgVal;
        preview.src = imgVal;
        preview.hidden = false;
    } else {
        heading.innerHTML = `<i class="fa-solid fa-plus text-crimson"></i> Add New Menu Item`;
        document.getElementById('productEditForm').reset();
        peId.value = '';
    }
    document.getElementById('productEditModal').classList.add('active');
}

function closeProductModal() {
    document.getElementById('productEditModal').classList.remove('active');
}

async function uploadImageIfSelected() {
    const fileInput = document.getElementById('peImageFile');
    if (!fileInput.files || fileInput.files.length === 0) return null;
    const formData = new FormData();
    formData.append('image', fileInput.files[0]);
    const res = await fetch(`${API_BASE_URL}/admin/upload`, { method: 'POST', body: formData });
    const data = await res.json();
    if (data.status !== 'success') {
        showToast(data.message || 'Image upload failed.', 'error');
        return undefined; // hard stop
    }
    return data.image_url;
}

async function handleSaveProduct() {
    const id = document.getElementById('peId').value;

    const uploadedUrl = await uploadImageIfSelected();
    if (uploadedUrl === undefined) return; // upload failed, abort save

    const payload = {
        name: document.getElementById('peName').value.trim(),
        name_nepali: document.getElementById('peNameNp').value.trim(),
        price: parseFloat(document.getElementById('pePrice').value),
        category: document.getElementById('peCategory').value,
        spicy_level: parseInt(document.getElementById('peSpicy').value),
        is_veg: parseInt(document.getElementById('peVeg').value),
        description: document.getElementById('peDesc').value.trim(),
        ingredients: document.getElementById('peIngredients').value.trim(),
        prep_time: document.getElementById('pePrep').value.trim(),
        image_url: uploadedUrl || document.getElementById('peImage').value
    };

    if (!payload.name || isNaN(payload.price) || payload.price <= 0) {
        showToast('Name and a valid price are required.', 'error');
        return;
    }

    const url = id ? `${API_BASE_URL}/products/${id}` : `${API_BASE_URL}/products`;
    const method = id ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.status === 'success') {
            showToast(id ? 'Menu item updated!' : 'New item added to the menu!', 'success');
            closeProductModal();
            refreshAll();
        } else {
            showToast(data.message || 'Save failed.', 'error');
        }
    } catch (err) {
        showToast('Backend unreachable.', 'error');
    }
}

async function handleDeleteProduct(productId) {
    const product = allProducts.find(p => p.id === productId);
    const productName = product ? product.name : 'this item';
    if (!confirm(`Remove "${productName}" from the menu permanently?`)) return;
    try {
        const res = await fetch(`${API_BASE_URL}/products/${productId}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.status === 'success') {
            showToast(`"${productName}" removed from menu.`, 'success');
            refreshAll();
        } else {
            showToast(data.message || 'Delete failed.', 'error');
        }
    } catch (err) {
        showToast('Backend unreachable.', 'error');
    }
}

// ORDERS MANAGEMENT
function renderOrdersList() {
    const wrap = document.getElementById('ordersList');
    const filter = document.getElementById('orderStatusFilter').value;
    const list = filter ? allOrders.filter(o => o.order_status === filter) : allOrders;

    document.getElementById('ordersCountLabel').textContent = `${list.length} order(s) shown`;

    if (list.length === 0) {
        wrap.innerHTML = `<div class="glass-card empty-state"><i class="fa-solid fa-box-open" style="font-size:2rem;margin-bottom:10px;"></i><p>No orders found.</p></div>`;
        return;
    }

    wrap.innerHTML = list.map(o => `
        <div class="order-row glass-card">
            <div class="order-id-cell">
                <strong>${o.order_id}</strong>
                <span>${fmtDate(o.created_at)}</span>
                <button class="items-btn" onclick="showOrderItems('${o.order_id}')">${o.items.length} item(s)</button>
            </div>
            <div class="order-meta">
                <strong>${o.customer_name} <span class="text-gray" style="font-weight:500;">• ${o.city}</span></strong>
                <p><i class="fa-solid fa-location-dot"></i> ${o.delivery_address}</p>
                <p><i class="fa-solid fa-phone"></i> ${o.customer_phone} • <i class="fa-solid fa-envelope"></i> ${o.customer_email}</p>
                <p><i class="fa-solid fa-wallet"></i> ${o.payment_method}
                   <span class="status-chip ${o.payment_status === 'Paid' ? 'st-paid' : 'st-pending'}">${o.payment_status}</span>
                   <span class="text-sm text-gray">TXN: ${o.transaction_id}</span></p>
            </div>
            <div class="order-amount">
                ₹${o.total}
                <small>Disc: ₹${o.discount} | Del: ₹${o.delivery_fee}</small>
            </div>
            <div class="order-controls">
                <span class="status-chip ${statusChipClass(o.order_status)}">${o.order_status}</span>
                <select class="status-select" onchange="handleStatusChange('${o.order_id}', this.value)">
                    ${['Received', 'Preparing', 'Out for Delivery', 'Delivered'].map(s =>
                        `<option ${s === o.order_status ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
            </div>
        </div>
    `).join('');
}

async function handleStatusChange(orderId, status) {
    try {
        const res = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        const data = await res.json();
        if (data.status === 'success') {
            showToast(`${orderId} → ${status}. Customer tracker updated live.`, 'success');
            const order = allOrders.find(o => o.order_id === orderId);
            if (order) order.order_status = status;
            document.getElementById('activeOrdersPill').textContent =
                allOrders.filter(o => o.order_status !== 'Delivered').length;
            renderRecentOrders();
        } else {
            showToast(data.message || 'Update failed.', 'error');
            renderOrdersList();
        }
    } catch (err) {
        showToast('Backend unreachable.', 'error');
    }
}

function showOrderItems(orderId) {
    const order = allOrders.find(o => o.order_id === orderId);
    if (!order) return;
    const body = document.getElementById('orderItemsBody');
    body.innerHTML = `
        <h3><i class="fa-solid fa-bag-shopping text-crimson"></i> Items in ${order.order_id}</h3>
        <p class="text-sm text-gray">${order.customer_name} — placed ${fmtDate(order.created_at)}</p>
        <div style="margin-top:15px;">
            ${order.items.map(it => `
                <div class="item-line">
                    <div>
                        <strong>${it.quantity} × ${it.product_name}</strong>
                        ${it.customizations ? `<small><i class="fa-solid fa-sliders"></i> ${it.customizations}</small>` : ''}
                    </div>
                    <strong>₹${(it.price * it.quantity).toFixed(0)}</strong>
                </div>
            `).join('')}
        </div>
        <div class="item-line" style="border:none;margin-top:10px;">
            <strong>Total</strong>
            <strong style="color:var(--primary-crimson);font-size:1.15rem;">₹${order.total}</strong>
        </div>
    `;
    document.getElementById('orderItemsModal').classList.add('active');
}

// MESSAGES INBOX
function renderMessages() {
    const wrap = document.getElementById('messagesList');
    const msgs = window.allMessages || [];
    if (msgs.length === 0) {
        wrap.innerHTML = `<div class="glass-card empty-state"><i class="fa-solid fa-envelope-open" style="font-size:2rem;margin-bottom:10px;"></i><p>No customer messages yet.</p></div>`;
        return;
    }
    wrap.innerHTML = msgs.map(m => `
        <div class="message-card glass-card">
            <div class="message-head">
                <div>
                    <strong>${m.subject}</strong>
                    <span class="reply-badge"><i class="fa-solid fa-reply"></i> Auto-reply emailed</span>
                </div>
                <span class="text-sm text-gray">${fmtDate(m.created_at)}</span>
            </div>
            <p class="message-sub">
                <i class="fa-solid fa-user"></i> ${m.name} &nbsp;
                <i class="fa-solid fa-envelope"></i> ${m.email}
                ${m.phone ? `&nbsp;<i class="fa-solid fa-phone"></i> ${m.phone}` : ''}
            </p>
            <p class="message-body-text">${m.message}</p>
        </div>
    `).join('');
}

// TOASTS
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}
