/* ==========================================================================
   NEPALI SNACKS CORNER - FRONTEND JAVASCRIPT LOGIC
   ========================================================================== */

const API_BASE_URL = 'http://127.0.0.1:5000/api';

// APP STATE
let productsData = [];
let cart = JSON.parse(localStorage.getItem('nsc_cart')) || [];
let activeCategory = 'all';
let activeCoupon = null;
let selectedPaymentMethod = 'UPI';
let lastPlacedOrder = null;
let selectedReviewRating = 5;

// DOM ELEMENTS
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    setupEventListeners();
    fetchProducts();
    updateCartUI();
    initTheme();
    loadSiteRatingStats();
}

// SETUP EVENT LISTENERS
function setupEventListeners() {
    // Category Chips
    document.querySelectorAll('.category-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeCategory = chip.dataset.category;
            fetchProducts();
        });
    });

    // Filters & Search
    document.getElementById('vegFilter').addEventListener('change', fetchProducts);
    document.getElementById('spicyFilter').addEventListener('change', fetchProducts);
    document.getElementById('sortFilter').addEventListener('change', fetchProducts);

    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');

    let searchDebounce;
    searchInput.addEventListener('input', () => {
        clearSearchBtn.hidden = !searchInput.value;
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(fetchProducts, 300);
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.hidden = true;
        fetchProducts();
    });

    // Cart Drawer Controls
    document.getElementById('cartTriggerBtn').addEventListener('click', openCartDrawer);
    document.getElementById('closeCartBtn').addEventListener('click', closeCartDrawer);
    document.getElementById('cartOverlay').addEventListener('click', closeCartDrawer);

    // Coupon
    document.getElementById('applyCouponBtn').addEventListener('click', handleApplyCoupon);

    // Checkout Modal
    document.getElementById('proceedCheckoutBtn').addEventListener('click', openCheckoutModal);
    document.getElementById('closeCheckoutModalBtn').addEventListener('click', closeCheckoutModal);
    document.getElementById('goToStep2Btn').addEventListener('click', handleGoToStep2);
    document.getElementById('backToStep1Btn').addEventListener('click', () => switchCheckoutStep(1));
    document.getElementById('authorizePaymentBtn').addEventListener('click', handleAuthorizePayment);

    // Payment Method Radio Switch
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            selectedPaymentMethod = e.target.value;
            // Toggle active class on payment cards for browsers without :has() support
            document.querySelectorAll('.payment-card').forEach(card => card.classList.remove('active'));
            e.target.closest('.payment-card').classList.add('active');
            renderGatewaySimulation(selectedPaymentMethod);
        });
    });

    // Order Tracker
    document.getElementById('searchOrderBtn').addEventListener('click', handleTrackOrder);
    document.getElementById('openTrackBtn').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('trackingSection').scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('trackOrderHeroBtn').addEventListener('click', () => {
        document.getElementById('trackingSection').scrollIntoView({ behavior: 'smooth' });
    });

    // Contact Form
    document.getElementById('sendContactBtn').addEventListener('click', handleSendContact);

    // Theme Toggle
    document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);

    // Product Modal Close
    document.getElementById('closeProductModalBtn').addEventListener('click', closeProductModal);

    // Promo Combo Banner Add Button
    document.getElementById('addComboBtn').addEventListener('click', () => {
        const comboProduct = productsData.find(p => p.id === 12);
        if (comboProduct) {
            addToCart(comboProduct, 1, 'Standard Platter');
        } else {
            showToast('Combo added to cart!', 'success');
        }
    });

    // Website Rating Widget
    document.getElementById('siteRateFab').addEventListener('click', openSiteRatingModal);
    document.getElementById('closeSiteRatingBtn').addEventListener('click', closeSiteRatingModal);
    document.getElementById('submitSiteRatingBtn').addEventListener('click', submitSiteRating);
}

// FETCH PRODUCTS FROM BACKEND FLASK API
async function fetchProducts() {
    const grid = document.getElementById('productGrid');
    grid.innerHTML = `<div class="loading-spinner"><i class="fa-solid fa-spinner fa-spin"></i> Fetching authentic Nepali menu...</div>`;

    const search = document.getElementById('searchInput').value;
    const veg = document.getElementById('vegFilter').value;
    const spicy = document.getElementById('spicyFilter').value;
    const sort = document.getElementById('sortFilter').value;

    let url = `${API_BASE_URL}/products?category=${activeCategory}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (veg) url += `&veg=${veg}`;
    if (spicy) url += `&spicy=${spicy}`;
    if (sort) url += `&sort_by=${sort}`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        if (data.status === 'success') {
            productsData = data.products;
            renderProducts(productsData);
        } else {
            grid.innerHTML = `<div class="text-gray">Failed to load menu items.</div>`;
        }
    } catch (err) {
        console.error("Error fetching products:", err);
        // Fallback rendering if backend is starting up
        grid.innerHTML = `<div class="text-gray"><p>Connecting to backend API...</p></div>`;
    }
}

// RENDER PRODUCTS
function renderProducts(products) {
    const grid = document.getElementById('productGrid');
    if (!products || products.length === 0) {
        grid.innerHTML = `
            <div class="no-products-box text-center" style="grid-column: 1/-1; padding: 40px;">
                <i class="fa-solid fa-bowl-rice text-crimson" style="font-size: 3rem; margin-bottom: 15px;"></i>
                <h3>No snacks match your filter criteria</h3>
                <p class="text-muted">Try adjusting your spicy level or search keywords.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = products.map(product => {
        const spicyChilies = '🌶️'.repeat(product.spicy_level) || 'Mild';
        const vegBadge = product.is_veg 
            ? `<span class="badge badge-veg"><i class="fa-solid fa-leaf"></i> VEG</span>`
            : `<span class="badge badge-nonveg"><i class="fa-solid fa-drumstick-bite"></i> NON-VEG</span>`;

        return `
            <div class="product-card">
                <div class="product-img-container">
                    <img src="${product.image_url}" alt="${product.name}" class="product-img" onclick="openProductModal(${product.id})">
                    <div class="product-badge-group">
                        ${vegBadge}
                    </div>
                    <div class="spicy-badge">${spicyChilies}</div>
                </div>

                <div class="product-info">
                    <div class="product-header-row">
                        <div>
                            <h3 class="product-title" onclick="openProductModal(${product.id})" style="cursor:pointer;">${product.name}</h3>
                            <span class="product-nepali">${product.name_nepali}</span>
                        </div>
                        <div class="product-rating">
                            <i class="fa-solid fa-star"></i> ${product.rating}
                        </div>
                    </div>

                    <p class="product-desc">${product.description}</p>

                    <div class="product-footer">
                        <div class="product-price">₹${product.price}</div>
                        <div style="display:flex; gap:8px;">
                            <button class="btn btn-sm btn-outline" title="Ratings & Reviews" onclick="openReviewsModal(${product.id})">
                                <i class="fa-solid fa-star text-gold"></i> ${product.rating}
                            </button>
                            <button class="btn btn-sm btn-primary" onclick="addToCartById(${product.id})">
                                <i class="fa-solid fa-cart-plus"></i> Add
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// CART MANAGEMENT
function addToCartById(productId) {
    const product = productsData.find(p => p.id === productId);
    if (product) {
        addToCart(product, 1, 'Standard Spiciness');
    }
}

function addToCart(product, quantity = 1, customizations = '') {
    const existingIndex = cart.findIndex(item => item.product_id === product.id && item.customizations === customizations);
    
    if (existingIndex > -1) {
        cart[existingIndex].quantity += quantity;
    } else {
        cart.push({
            product_id: product.id,
            product_name: product.name,
            price: product.price,
            quantity: quantity,
            image_url: product.image_url,
            customizations: customizations
        });
    }

    saveCart();
    updateCartUI();
    showToast(`Added <strong>${product.name}</strong> to your bag!`, 'success');
    openCartDrawer();
}

function updateCartQuantity(index, newQty) {
    if (newQty <= 0) {
        cart.splice(index, 1);
    } else {
        cart[index].quantity = newQty;
    }
    saveCart();
    updateCartUI();
}

function saveCart() {
    localStorage.setItem('nsc_cart', JSON.stringify(cart));
}

function updateCartUI() {
    const cartBadge = document.getElementById('cartBadge');
    const wrapper = document.getElementById('cartItemsWrapper');
    const subtotalEl = document.getElementById('cartSubtotal');
    const discountRow = document.getElementById('discountRow');
    const discountEl = document.getElementById('cartDiscount');
    const deliveryFeeEl = document.getElementById('cartDeliveryFee');
    const totalEl = document.getElementById('cartTotal');

    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalCount;

    if (cart.length === 0) {
        wrapper.innerHTML = `
            <div class="empty-cart-state text-center" style="padding: 40px 0;">
                <i class="fa-solid fa-bag-shopping text-gray" style="font-size: 3rem; margin-bottom: 15px;"></i>
                <p class="text-muted">Your shopping bag is currently empty.</p>
                <a href="#menu" onclick="closeCartDrawer()" class="btn btn-sm btn-outline" style="margin-top:15px;">Browse Menu</a>
            </div>
        `;
        subtotalEl.textContent = '₹0';
        totalEl.textContent = '₹0';
        return;
    }

    wrapper.innerHTML = cart.map((item, index) => `
        <div class="cart-item">
            <img src="${item.image_url}" alt="${item.product_name}" class="cart-item-img">
            <div class="cart-item-details">
                <div class="cart-item-title">${item.product_name}</div>
                <div class="cart-item-price">₹${item.price}</div>
                <div class="qty-controls">
                    <button class="qty-btn" onclick="updateCartQuantity(${index}, ${item.quantity - 1})">-</button>
                    <span class="qty-val">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateCartQuantity(${index}, ${item.quantity + 1})">+</button>
                </div>
            </div>
            <button class="remove-btn" onclick="updateCartQuantity(${index}, 0)" style="background:none;border:none;color:var(--text-muted);cursor:pointer;">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </div>
    `).join('');

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let discount = 0;

    if (activeCoupon) {
        discount = (subtotal * activeCoupon.percent) / 100;
        discountRow.hidden = false;
        discountEl.textContent = `-₹${discount.toFixed(0)}`;
    } else {
        discountRow.hidden = true;
    }

    const deliveryFee = subtotal >= 600 ? 0 : 50;
    deliveryFeeEl.textContent = deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`;

    const total = Math.max(0, subtotal - discount + deliveryFee);

    subtotalEl.textContent = `₹${subtotal}`;
    totalEl.textContent = `₹${total.toFixed(0)}`;
}

function handleApplyCoupon() {
    const input = document.getElementById('couponCodeInput').value.trim().toUpperCase();
    if (input === 'NEPALI10') {
        activeCoupon = { code: 'NEPALI10', percent: 10 };
        showToast('Promo code NEPALI10 applied! 10% Discount active.', 'success');
    } else if (input === 'MOMO20') {
        activeCoupon = { code: 'MOMO20', percent: 20 };
        showToast('Promo code MOMO20 applied! 20% Discount active.', 'success');
    } else {
        showToast('Invalid coupon code. Try NEPALI10 or MOMO20.', 'error');
        return;
    }
    updateCartUI();
}

function openCartDrawer() {
    document.getElementById('cartDrawer').classList.add('active');
    document.getElementById('cartOverlay').classList.add('active');
}

function closeCartDrawer() {
    document.getElementById('cartDrawer').classList.remove('active');
    document.getElementById('cartOverlay').classList.remove('active');
}

// CHECKOUT & ONLINE PAYMENT FLOW
function openCheckoutModal() {
    if (cart.length === 0) {
        showToast('Your bag is empty! Add items first.', 'error');
        return;
    }
    closeCartDrawer();
    switchCheckoutStep(1);
    document.getElementById('checkoutModalOverlay').classList.add('active');
}

function closeCheckoutModal() {
    resetPendingUpiReturn();
    document.getElementById('checkoutModalOverlay').classList.remove('active');
}

function switchCheckoutStep(step) {
    if (step !== 2) {
        resetPendingUpiReturn();
    }
    document.getElementById('checkoutStep1').hidden = step !== 1;
    document.getElementById('checkoutStep2').hidden = step !== 2;
    document.getElementById('checkoutStep3').hidden = step !== 3;

    document.getElementById('stepIndicator1').classList.toggle('active', step >= 1);
    document.getElementById('stepIndicator2').classList.toggle('active', step >= 2);
    document.getElementById('stepIndicator3').classList.toggle('active', step >= 3);
}

function handleGoToStep2() {
    const name = document.getElementById('chkName').value.trim();
    const phone = document.getElementById('chkPhone').value.trim();
    const email = document.getElementById('chkEmail').value.trim();
    const address = document.getElementById('chkAddress').value.trim();

    if (!name || !phone || !email || !address) {
        showToast('Please complete all delivery fields.', 'error');
        return;
    }

    switchCheckoutStep(2);
    renderGatewaySimulation(selectedPaymentMethod);
}

// MERCHANT UPI & QR CONFIGURATION
const UPI_STORAGE_KEY = 'nsc_merchant_upi_id';
let MERCHANT_UPI_ID = localStorage.getItem(UPI_STORAGE_KEY) || 'nepalisnackscorner@okaxis';
const MERCHANT_NAME = 'Nepali Snacks Corner';
const MERCHANT_QR_FALLBACK = 'assets/payment_qr.jpg';

let awaitingUpiReturn = false;
let upiAppLeftTab = false;
let upiLaunchTime = 0;
let isSubmittingOrder = false;
let upiQrDebounceTimer = null;

function resetPendingUpiReturn() {
    awaitingUpiReturn = false;
    upiAppLeftTab = false;
    upiLaunchTime = 0;
}

function buildQrCodeUrl(upiUrl) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUrl)}&margin=8`;
}

function handleUpiReturnCheck() {
    if (!awaitingUpiReturn || isSubmittingOrder) return;
    if (!upiAppLeftTab || Date.now() - upiLaunchTime < 2000) return;

    const modalOpen = document.getElementById('checkoutModalOverlay')?.classList.contains('active');
    const step2Visible = !document.getElementById('checkoutStep2')?.hidden;
    if (!modalOpen || !step2Visible || cart.length === 0) {
        resetPendingUpiReturn();
        return;
    }

    resetPendingUpiReturn();
    showToast('Payment completed! Placing your order automatically...', 'success');
    handleAuthorizePayment();
}

document.addEventListener('visibilitychange', () => {
    if (!awaitingUpiReturn) return;
    if (document.hidden) {
        upiAppLeftTab = true;
    } else {
        handleUpiReturnCheck();
    }
});

window.addEventListener('blur', () => {
    if (awaitingUpiReturn) {
        upiAppLeftTab = true;
    }
});

window.addEventListener('focus', () => {
    handleUpiReturnCheck();
});

function getLiveCartTotal() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discount = activeCoupon ? (subtotal * activeCoupon.percent) / 100 : 0;
    const deliveryFee = subtotal >= 600 ? 0 : 50;
    return Math.max(0, Math.round(subtotal - discount + deliveryFee));
}

function generateUpiUrl(customUpiId = null) {
    const upiId = customUpiId || MERCHANT_UPI_ID;
    const amount = getLiveCartTotal();
    const note = encodeURIComponent(`Nepali Snacks Order - ${Date.now().toString().slice(-6)}`);
    const name = encodeURIComponent(MERCHANT_NAME);
    return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${name}&am=${amount}&cu=INR&tn=${note}`;
}

function launchUpiApp(specificApp = null) {
    const upiIdInput = document.getElementById('merchantUpiIdInput');
    if (upiIdInput && upiIdInput.value.trim()) {
        MERCHANT_UPI_ID = upiIdInput.value.trim();
        localStorage.setItem(UPI_STORAGE_KEY, MERCHANT_UPI_ID);
    }

    const amount = getLiveCartTotal();
    if (amount <= 0) {
        showToast('Invalid payable amount.', 'error');
        return;
    }

    const note = encodeURIComponent(`Order - ${Date.now().toString().slice(-5)}`);
    const name = encodeURIComponent(MERCHANT_NAME);
    const upiUrl = `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${name}&am=${amount}&cu=INR&tn=${note}`;

    awaitingUpiReturn = true;
    upiAppLeftTab = false;
    upiLaunchTime = Date.now();

    const statusBanner = document.getElementById('upiAutoOrderBanner');
    if (statusBanner) {
        statusBanner.hidden = false;
    }

    // App-specific intent schemes where supported, falling back to standard upi://
    if (specificApp === 'gpay') {
        window.location.href = `tez://upi/pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${name}&am=${amount}&cu=INR&tn=${note}`;
        setTimeout(() => { window.location.href = upiUrl; }, 1000);
    } else if (specificApp === 'phonepe') {
        window.location.href = `phonepe://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${name}&am=${amount}&cu=INR&tn=${note}`;
        setTimeout(() => { window.location.href = upiUrl; }, 1000);
    } else if (specificApp === 'paytm') {
        window.location.href = `paytmmp://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${name}&am=${amount}&cu=INR&tn=${note}`;
        setTimeout(() => { window.location.href = upiUrl; }, 1000);
    } else {
        window.location.href = upiUrl;
    }

    showToast(`Opening UPI app for ₹${amount}. Order will auto-place when you return!`, 'success');
}

function copyUpiId() {
    const id = document.getElementById('merchantUpiIdInput') ? document.getElementById('merchantUpiIdInput').value : MERCHANT_UPI_ID;
    navigator.clipboard.writeText(id).then(() => {
        showToast(`UPI ID "${id}" copied to clipboard!`, 'success');
    }).catch(() => {
        showToast(`UPI ID: ${id}`, 'success');
    });
}

function updateCheckoutPrimaryButton(method, totalAmount) {
    const btn = document.getElementById('authorizePaymentBtn');
    if (!btn) return;
    if (method === 'UPI' || method === 'Paytm' || method === 'PhonePe') {
        btn.innerHTML = `<i class="fa-solid fa-circle-check"></i> Payment Done — Place Order Now (₹${totalAmount})`;
    } else if (method === 'COD') {
        btn.innerHTML = `<i class="fa-solid fa-check"></i> Confirm Cash on Delivery Order (₹${totalAmount})`;
    } else {
        btn.innerHTML = `<i class="fa-solid fa-lock"></i> Authorize & Pay Now (₹${totalAmount})`;
    }
}

/**
 * Render dynamic-amount UPI QR card and UTR verification box for QR-enabled gateways.
 */
function renderMerchantQrSection({ title, subtitle, totalAmount }) {
    const qrCodeUrl = buildQrCodeUrl(generateUpiUrl());

    return `
        <div class="upi-qr-section">
            <div class="upi-qr-card">
                <div class="upi-qr-wrapper">
                    <img src="${qrCodeUrl}" onerror="this.onerror=null; this.src='${MERCHANT_QR_FALLBACK}';" alt="Dynamic UPI Payment QR Code" class="upi-qr-img" id="upiQrImage">
                </div>
                <div class="upi-qr-info">
                    <h5><i class="fa-solid fa-qrcode"></i> ${title}</h5>
                    <p class="text-sm text-gray">${subtitle}</p>
                    <p class="upi-qr-amount-note">
                        <i class="fa-solid fa-bolt"></i> Amount Pre-filled: <strong>₹${totalAmount}</strong> (no manual entry needed)
                    </p>
                    <div class="upi-id-copy-row">
                        <span class="upi-id-label">Merchant UPI ID (saved for future QR scans):</span>
                        <div class="upi-id-box">
                            <input type="text" id="merchantUpiIdInput" value="${MERCHANT_UPI_ID}" oninput="debouncedUpdateUpiQr(this.value)" onchange="updateUpiQr(this.value)" placeholder="Enter your FamPay / UPI ID">
                            <button type="button" class="copy-upi-btn" onclick="copyUpiId()" title="Copy UPI ID">
                                <i class="fa-regular fa-copy"></i> Copy
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div id="upiAutoOrderBanner" class="upi-auto-order-banner" hidden>
            <i class="fa-solid fa-spinner fa-spin"></i> Waiting for you to finish paying <strong>₹${totalAmount}</strong> in your UPI app — your order will be placed automatically when you return.
        </div>
        <div class="upi-verification-box">
            <div class="form-group" style="margin-bottom:0;">
                <label style="font-size:0.85rem;"><i class="fa-solid fa-receipt"></i> UPI Reference / UTR Number (Optional)</label>
                <input type="text" id="upiUtrNumber" placeholder="e.g. 4231XXXXXXXX (12-digit UTR after scanning QR)" onkeydown="if(event.key==='Enter'){event.preventDefault();handleAuthorizePayment();}">
                <span class="text-sm text-gray" style="font-size:0.75rem; margin-top:2px;">
                    After scanning and paying <strong>₹${totalAmount}</strong>, click <strong>Payment Done — Place Order Now</strong> below to complete your order immediately.
                </span>
            </div>
        </div>
    `;
}

function renderGatewaySimulation(method) {
    const box = document.getElementById('gatewaySimulationBox');
    const totalAmount = getLiveCartTotal();
    updateCheckoutPrimaryButton(method, totalAmount);

    if (method === 'UPI') {
        box.innerHTML = `
            <div class="live-upi-container">
                <div class="upi-header-banner">
                    <div class="upi-amount-pill">
                        <span class="upi-amount-label">Payable Amount</span>
                        <span class="upi-amount-val">₹${totalAmount}</span>
                    </div>
                    <div class="upi-live-badge">
                        <span class="live-pulse"></span> LIVE UPI / QR PAYMENT
                    </div>
                </div>

                ${renderMerchantQrSection({
                    title: 'Scan QR Code with Any UPI App',
                    subtitle: 'GPay • PhonePe • Paytm • FamPay • BHIM • Cred • Amazon Pay',
                    totalAmount
                })}

                <div class="upi-instruction-text" style="margin-top:14px;">
                    <i class="fa-solid fa-bolt text-gold"></i> Or tap below on mobile to pay <strong>₹${totalAmount}</strong> — your order places automatically when you return.
                </div>

                <!-- DIRECT 1-CLICK UPI APP LAUNCHERS -->
                <div class="upi-intent-action-group">
                    <button type="button" class="btn-upi-intent btn-upi-primary" onclick="launchUpiApp()">
                        <i class="fa-solid fa-mobile-screen-button"></i>
                        <span>Pay <strong>₹${totalAmount}</strong> via Installed UPI App</span>
                    </button>

                    <div class="upi-apps-quick-grid">
                        <button type="button" class="upi-app-btn gpay-btn" onclick="launchUpiApp('gpay')" title="Pay using Google Pay">
                            <i class="fa-brands fa-google-pay"></i> GPay
                        </button>
                        <button type="button" class="upi-app-btn phonepe-btn" onclick="launchUpiApp('phonepe')" title="Pay using PhonePe">
                            <i class="fa-solid fa-shield-halved"></i> PhonePe
                        </button>
                        <button type="button" class="upi-app-btn paytm-btn" onclick="launchUpiApp('paytm')" title="Pay using Paytm">
                            <i class="fa-solid fa-wallet"></i> Paytm
                        </button>
                        <button type="button" class="upi-app-btn bhim-btn" onclick="launchUpiApp()" title="Pay using BHIM or Any UPI">
                            <i class="fa-solid fa-building-columns"></i> BHIM / Other
                        </button>
                    </div>
                </div>
            </div>
        `;
    } else if (method === 'Paytm') {
        box.innerHTML = `
            <div class="paytm-sim-form">
                <div class="upi-header-banner">
                    <div class="upi-amount-pill">
                        <span class="upi-amount-label">Payable Amount</span>
                        <span class="upi-amount-val">₹${totalAmount}</span>
                    </div>
                    <button type="button" class="upi-app-btn paytm-btn" onclick="launchUpiApp('paytm')">
                        <i class="fa-solid fa-wallet"></i> Open Paytm App
                    </button>
                </div>
                <h4 style="color:#00BAF2; margin-bottom:10px;"><i class="fa-solid fa-wallet"></i> Paytm QR & Wallet Payment</h4>
                ${renderMerchantQrSection({
                    title: 'Scan QR with Paytm App',
                    subtitle: 'Open Paytm → Scan QR → ₹' + totalAmount + ' fills automatically',
                    totalAmount
                })}
            </div>
        `;
    } else if (method === 'PhonePe') {
        box.innerHTML = `
            <div class="phonepe-sim-form">
                <div class="upi-header-banner">
                    <div class="upi-amount-pill">
                        <span class="upi-amount-label">Payable Amount</span>
                        <span class="upi-amount-val">₹${totalAmount}</span>
                    </div>
                    <button type="button" class="upi-app-btn phonepe-btn" onclick="launchUpiApp('phonepe')">
                        <i class="fa-solid fa-shield-halved"></i> Open PhonePe App
                    </button>
                </div>
                <h4 style="color:#5F259F; margin-bottom:10px;"><i class="fa-solid fa-shield-halved"></i> PhonePe QR & UPI Payment</h4>
                ${renderMerchantQrSection({
                    title: 'Scan QR with PhonePe App',
                    subtitle: 'Open PhonePe → Scan QR → ₹' + totalAmount + ' fills automatically',
                    totalAmount
                })}
            </div>
        `;
    } else if (method === 'NetBanking') {
        box.innerHTML = `
            <div class="netbanking-sim-form">
                <h4 style="color:#0B5ED7; margin-bottom:10px;"><i class="fa-solid fa-building-columns"></i> Internet Banking</h4>
                <div class="form-group">
                    <label>Select Your Bank</label>
                    <select id="netbankingBank">
                        <option>State Bank of India (SBI)</option>
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>Axis Bank</option>
                        <option>Kotak Mahindra Bank</option>
                        <option>Punjab National Bank (PNB)</option>
                        <option>Bank of Baroda</option>
                    </select>
                </div>
                <p class="text-sm text-gray"><i class="fa-solid fa-lock"></i> You will be redirected to your bank's secure portal to complete the payment.</p>
            </div>
        `;
    } else if (method === 'Card') {
        box.innerHTML = `
            <div class="card-sim-form">
                <h4 style="color:#3B82F6; margin-bottom:10px;"><i class="fa-solid fa-credit-card"></i> Credit / Debit Card</h4>
                <div class="form-group">
                    <label>Cardholder Name</label>
                    <input type="text" value="AYUSH VARTAK">
                </div>
                <div class="form-group-row">
                    <div class="form-group">
                        <label>Card Number</label>
                        <input type="text" value="4111 •••• •••• 1111">
                    </div>
                    <div class="form-group">
                        <label>EXP / CVV</label>
                        <input type="text" value="12/28 • 888">
                    </div>
                </div>
            </div>
        `;
    } else {
        box.innerHTML = `
            <div class="cod-sim-box text-center">
                <h4 style="color:#10B981;"><i class="fa-solid fa-hand-holding-dollar"></i> Cash on Delivery</h4>
                <p class="text-sm text-gray">Pay cash to our fast delivery executive when your hot snacks arrive at your doorstep.</p>
            </div>
        `;
    }
}

function debouncedUpdateUpiQr(newUpiId) {
    clearTimeout(upiQrDebounceTimer);
    upiQrDebounceTimer = setTimeout(() => updateUpiQr(newUpiId), 450);
}

function updateUpiQr(newUpiId) {
    if (newUpiId && newUpiId.trim()) {
        MERCHANT_UPI_ID = newUpiId.trim();
        localStorage.setItem(UPI_STORAGE_KEY, MERCHANT_UPI_ID);
        const qrEl = document.getElementById('upiQrImage');
        if (qrEl) {
            qrEl.src = buildQrCodeUrl(generateUpiUrl(MERCHANT_UPI_ID));
        }
    }
}

async function handleAuthorizePayment() {
    if (isSubmittingOrder) return;
    isSubmittingOrder = true;
    resetPendingUpiReturn();

    const authorizeBtn = document.getElementById('authorizePaymentBtn');
    authorizeBtn.disabled = true;
    authorizeBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Placing Order...`;

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discount = activeCoupon ? (subtotal * activeCoupon.percent) / 100 : 0;
    const deliveryFee = subtotal >= 600 ? 0 : 50;
    const total = subtotal - discount + deliveryFee;

    const utrInput = document.getElementById('upiUtrNumber');
    const upiUtr = utrInput ? utrInput.value.trim() : '';

    const payload = {
        customer_name: document.getElementById('chkName').value,
        customer_phone: document.getElementById('chkPhone').value,
        customer_email: document.getElementById('chkEmail').value,
        city: document.getElementById('chkCity').value,
        delivery_address: document.getElementById('chkAddress').value,
        payment_method: selectedPaymentMethod,
        subtotal: subtotal,
        discount: discount,
        delivery_fee: deliveryFee,
        total: total,
        upi_utr: upiUtr,
        items: cart
    };

    try {
        const res = await fetch(`${API_BASE_URL}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (data.status === 'success') {
            lastPlacedOrder = data.order;
            // Clear cart
            cart = [];
            saveCart();
            updateCartUI();

            renderOrderReceipt(lastPlacedOrder, payload);
            switchCheckoutStep(3);
            showToast('Payment Confirmed & Order Placed!', 'success');
        } else {
            showToast(data.message || 'Payment processing failed.', 'error');
        }
    } catch (err) {
        console.error("Order processing error:", err);
        showToast('Payment API server offline. Check backend running.', 'error');
    } finally {
        isSubmittingOrder = false;
        authorizeBtn.disabled = false;
        updateCheckoutPrimaryButton(selectedPaymentMethod, getLiveCartTotal());
    }
}

function renderOrderReceipt(order, payload) {
    const step3 = document.getElementById('checkoutStep3');
    step3.innerHTML = `
        <div class="receipt-box text-center">
            <div class="success-icon-circle" style="width:70px;height:70px;background:rgba(16,185,129,0.1);color:#10B981;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto 15px;">
                <i class="fa-solid fa-check"></i>
            </div>
            <h2 style="color:var(--text-primary);">Order Confirmed!</h2>
            <p class="text-sm text-gray">Thank you ${payload.customer_name}. Your payment via <strong>${payload.payment_method}</strong> was successful.</p>

            <div class="receipt-details-card glass-card" style="margin:20px 0; padding:20px; text-align:left;">
                <div style="display:flex; justify-space-between; margin-bottom:8px;">
                    <span>Order Reference ID:</span>
                    <strong style="color:var(--primary-crimson); font-size:1.1rem;">${order.order_id}</strong>
                </div>
                <div style="display:flex; justify-space-between; margin-bottom:8px;">
                    <span>Online Transaction ID:</span>
                    <strong>${order.transaction_id}</strong>
                </div>
                <div style="display:flex; justify-space-between; margin-bottom:8px;">
                    <span>Payment Status:</span>
                    <span class="badge badge-veg">${order.payment_status}</span>
                </div>
                <div style="display:flex; justify-space-between; margin-bottom:8px;">
                    <span>Estimated Delivery:</span>
                    <strong>${order.estimated_delivery}</strong>
                </div>
                <hr style="margin:12px 0; border:0; border-top:1px solid var(--border-color);">
                <div style="display:flex; justify-space-between; font-weight:800; font-size:1.1rem;">
                    <span>Total Paid:</span>
                    <span style="color:var(--primary-crimson);">₹${payload.total}</span>
                </div>
            </div>

            <div class="receipt-actions" style="display:flex; gap:12px;">
                <button class="btn btn-primary flex-grow" onclick="trackNewOrder('${order.order_id}')">
                    <i class="fa-solid fa-truck-fast"></i> Track Order Live
                </button>
                <button class="btn btn-outline" onclick="closeCheckoutModal()">Close</button>
            </div>
        </div>
    `;
}

function trackNewOrder(orderId) {
    closeCheckoutModal();
    document.getElementById('trackOrderIdInput').value = orderId;
    document.getElementById('trackingSection').scrollIntoView({ behavior: 'smooth' });
    handleTrackOrder();
}

// LIVE ORDER TRACKING
async function handleTrackOrder() {
    const input = document.getElementById('trackOrderIdInput').value.trim();
    const display = document.getElementById('trackerResultDisplay');

    if (!input) {
        showToast('Please enter your Order ID.', 'error');
        return;
    }

    display.hidden = false;
    display.innerHTML = `<div class="text-center" style="padding:20px;"><i class="fa-solid fa-spinner fa-spin"></i> Checking order live status...</div>`;

    try {
        const res = await fetch(`${API_BASE_URL}/orders/${input}`);
        const data = await res.json();

        if (data.status === 'success') {
            const ord = data.order;
            renderTrackerUI(ord);
        } else {
            display.innerHTML = `
                <div class="text-center text-crimson" style="padding:20px;">
                    <i class="fa-solid fa-circle-exclamation" style="font-size:2rem;margin-bottom:10px;"></i>
                    <p>${data.message}</p>
                </div>
            `;
        }
    } catch (err) {
        display.innerHTML = `<div class="text-center text-gray" style="padding:20px;">Could not connect to tracking server.</div>`;
    }
}

function renderTrackerUI(ord) {
    const display = document.getElementById('trackerResultDisplay');

    // Stepper logic
    const statusMap = { 'Received': 1, 'Preparing': 2, 'Out for Delivery': 3, 'Delivered': 4 };
    const currentStep = statusMap[ord.order_status] || 2;
    const progressWidth = ((currentStep - 1) / 3) * 100;

    display.innerHTML = `
        <div class="tracker-live-box glass-card" style="padding:25px; margin-top:20px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h4>Order <span style="color:var(--primary-crimson);">${ord.order_id}</span></h4>
                    <p class="text-sm text-gray">Customer: ${ord.customer_name} • ${ord.city}</p>
                </div>
                <span class="badge badge-veg" style="font-size:0.9rem;">${ord.order_status}</span>
            </div>

            <!-- Stepper Bar -->
            <div class="stepper-wrapper">
                <div class="stepper-line">
                    <div class="stepper-line-fill" style="width: ${progressWidth}%;"></div>
                </div>

                <div class="step-node ${currentStep >= 1 ? 'active' : ''}">
                    <div class="node-icon"><i class="fa-solid fa-receipt"></i></div>
                    <span>Received</span>
                </div>

                <div class="step-node ${currentStep >= 2 ? 'active' : ''}">
                    <div class="node-icon"><i class="fa-solid fa-fire-burner"></i></div>
                    <span>Preparing</span>
                </div>

                <div class="step-node ${currentStep >= 3 ? 'active' : ''}">
                    <div class="node-icon"><i class="fa-solid fa-motorcycle"></i></div>
                    <span>On The Way</span>
                </div>

                <div class="step-node ${currentStep >= 4 ? 'active' : ''}">
                    <div class="node-icon"><i class="fa-solid fa-house-chimney-check"></i></div>
                    <span>Delivered</span>
                </div>
            </div>

            <div style="background:var(--bg-light); padding:15px; border-radius:var(--radius-sm); font-size:0.9rem;">
                <p><strong><i class="fa-solid fa-user-ninja"></i> Delivery Partner:</strong> Pasang Sherpa (+977 9849991122)</p>
                <p><strong><i class="fa-solid fa-location-dot"></i> Delivery Address:</strong> ${ord.delivery_address}</p>
                <p><strong><i class="fa-solid fa-credit-card"></i> Payment Method:</strong> ${ord.payment_method} (${ord.payment_status})</p>
            </div>
        </div>
    `;
}

// ONLINE CONTACT EMAIL DISPATCH
async function handleSendContact() {
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const phone = document.getElementById('contactPhone').value.trim();
    const subject = document.getElementById('contactSubject').value.trim();
    const message = document.getElementById('contactMessage').value.trim();

    if (!name || !email || !subject || !message) {
        showToast('Please fill in all required contact fields.', 'error');
        return;
    }

    const btn = document.getElementById('sendContactBtn');
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Dispatched Email...`;

    try {
        const res = await fetch(`${API_BASE_URL}/contact`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, subject, message })
        });

        const data = await res.json();
        if (data.status === 'success') {
            showToast(data.message, 'success');
            document.getElementById('contactForm').reset();
        } else {
            showToast(data.message || 'Failed to send message.', 'error');
        }
    } catch (err) {
        showToast('Contact server unreachable.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Send Online Email Message`;
    }
}

// PRODUCT QUICK VIEW MODAL
async function openProductModal(productId) {
    const modal = document.getElementById('productModalOverlay');
    const modalBody = document.getElementById('productModalBody');

    modalBody.innerHTML = `<div class="text-center" style="padding:40px;"><i class="fa-solid fa-spinner fa-spin"></i> Loading snack details...</div>`;
    modal.classList.add('active');

    try {
        const res = await fetch(`${API_BASE_URL}/products/${productId}`);
        const data = await res.json();

        if (data.status === 'success') {
            const p = data.product;
            const spicyChilies = '🌶️'.repeat(p.spicy_level) || 'Non-spicy';
            selectedReviewRating = 5;

            modalBody.innerHTML = `
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:30px;">
                    <div>
                        <img src="${p.image_url}" alt="${p.name}" style="width:100%; border-radius:var(--radius-md); box-shadow:var(--shadow-md);">
                    </div>
                    <div>
                        <span class="sub-heading">${p.category.toUpperCase()}</span>
                        <h2 style="margin:5px 0;">${p.name}</h2>
                        <span class="product-nepali" style="font-size:1rem;">${p.name_nepali}</span>
                        <div style="margin:12px 0; font-size:1.1rem; color:var(--primary-crimson); font-weight:800;">
                            ₹${p.price}
                            <span class="product-rating" style="font-size:0.9rem;"><i class="fa-solid fa-star"></i> ${p.rating} (${p.reviews_count} reviews)</span>
                        </div>
                        <p class="text-muted" style="margin-bottom:15px;">${p.description}</p>

                        <div style="background:var(--bg-light); padding:14px; border-radius:var(--radius-sm); font-size:0.875rem; margin-bottom:20px;">
                            <p><strong>Spice Index:</strong> ${spicyChilies}</p>
                            <p><strong>Prep Time:</strong> ${p.prep_time}</p>
                            <p><strong>Ingredients:</strong> ${p.ingredients}</p>
                        </div>

                        <button class="btn btn-primary btn-block" onclick="addToCartById(${p.id}); closeProductModal();">
                            <i class="fa-solid fa-cart-plus"></i> Add To Bag (₹${p.price})
                        </button>
                    </div>
                </div>

                <div class="reviews-section" style="margin-top:30px; border-top:1px solid var(--border-color); padding-top:20px;">
                    <h4 style="margin-bottom:15px;"><i class="fa-solid fa-star text-gold"></i> Ratings &amp; Reviews (${(p.reviews || []).length})</h4>
                    <div id="modalReviewsList">
                        ${(p.reviews && p.reviews.length) ? p.reviews.map(r => `
                            <div class="review-item" style="background:var(--bg-light); padding:12px 14px; border-radius:var(--radius-sm); margin-bottom:10px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                                    <strong style="font-size:0.9rem;"><i class="fa-solid fa-circle-user"></i> ${r.customer_name}</strong>
                                    <span class="review-stars" style="color:#F59E0B; font-size:0.8rem;">${renderStarsHtml(r.rating)}</span>
                                </div>
                                <p class="text-muted" style="font-size:0.85rem; margin:0;">${r.comment}</p>
                            </div>
                        `).join('') : '<p class="text-muted text-sm">No reviews yet. Be the first to review this snack!</p>'}
                    </div>

                    <div class="review-form-box" style="background:var(--bg-light); padding:16px; border-radius:var(--radius-md); margin-top:18px;">
                        <h5 style="margin-bottom:5px;"><i class="fa-solid fa-pen-to-square text-crimson"></i> Write a Review</h5>
                        <p class="text-sm text-gray" style="margin:0 0 10px;"><i class="fa-solid fa-circle-check text-success"></i> Verified purchase only — enter the Order ID you received when ordering this snack.</p>
                        <input type="text" id="reviewOrderIdInput" placeholder="Your Order ID (e.g. NSC-89234) *" style="width:100%; margin-bottom:10px;">
                        <input type="text" id="reviewNameInput" placeholder="Your name *" style="width:100%; margin-bottom:10px;">
                        <div class="star-picker" id="starPicker" style="font-size:1.5rem; color:#F59E0B; cursor:pointer; margin-bottom:10px;" data-product="${p.id}">
                            ${[1,2,3,4,5].map(i => `<i class="fa-${i <= 5 ? 'solid' : ''} fa-star star-opt" data-val="${i}" onclick="setReviewRating(${i})"></i>`).join('')}
                            <span class="text-sm text-gray" id="ratingLabel">5 - Excellent!</span>
                        </div>
                        <textarea id="reviewCommentInput" rows="3" placeholder="Share your taste experience..." style="width:100%; margin-bottom:10px;"></textarea>
                        <button class="btn btn-primary btn-sm" onclick="submitReview(${p.id})">
                            <i class="fa-solid fa-paper-plane"></i> Submit Review
                        </button>
                    </div>
                </div>
            `;
        }
    } catch (err) {
        modalBody.innerHTML = `<div class="text-center text-crimson">Failed to load details.</div>`;
    }
}

function closeProductModal() {
    document.getElementById('productModalOverlay').classList.remove('active');
}

// PRODUCT REVIEWS

async function openReviewsModal(productId) {
    await openProductModal(productId);
    setTimeout(() => {
        const section = document.querySelector('.reviews-section');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200);
}

const ratingLabels = { 1: '1 - Poor', 2: '2 - Fair', 3: '3 - Good', 4: '4 - Very Good', 5: '5 - Excellent!' };

function renderStarsHtml(n) {
    let s = '';
    for (let i = 1; i <= 5; i++) {
        s += `<i class="fa-${i <= n ? 'solid' : 'regular'} fa-star"></i>`;
    }
    return s;
}

function setReviewRating(val) {
    selectedReviewRating = val;
    document.querySelectorAll('#starPicker .star-opt').forEach(el => {
        const v = parseInt(el.dataset.val);
        el.className = `fa-${v <= val ? 'solid' : 'regular'} fa-star star-opt`;
    });
    const label = document.getElementById('ratingLabel');
    if (label) label.textContent = ratingLabels[val];
}

async function submitReview(productId) {
    const orderEl = document.getElementById('reviewOrderIdInput');
    const nameEl = document.getElementById('reviewNameInput');
    const commentEl = document.getElementById('reviewCommentInput');
    const orderId = orderEl.value.trim();
    const name = nameEl.value.trim();
    const comment = commentEl.value.trim();

    if (!orderId) {
        showToast('Please enter the Order ID you used to purchase this item.', 'error');
        return;
    }
    if (!name || !comment) {
        showToast('Please enter your name and a short review.', 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/reviews`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                product_id: productId,
                customer_name: name,
                rating: selectedReviewRating,
                comment: comment,
                order_id: orderId
            })
        });
        const data = await res.json();
        if (data.status === 'success') {
            showToast('Thank you! Your review has been posted.', 'success');
            fetchProducts();
            openProductModal(productId);
        } else {
            showToast(data.message || 'Failed to submit review.', 'error');
        }
    } catch (err) {
        showToast('Server unreachable. Try again later.', 'error');
    }
}

// LIVE WEBSITE RATING
let siteRating = 5;

async function loadSiteRatingStats() {
    try {
        const res = await fetch(`${API_BASE_URL}/website-rating`);
        const data = await res.json();
        if (data.status === 'success') {
            const s = data.stats;
            const el = document.getElementById('siteRatingLive');
            if (!el) return;
            el.innerHTML = s.total > 0
                ? `<i class="fa-solid fa-star text-gold"></i> <strong>${s.average}/5</strong> live rating from ${s.total} visitor${s.total === 1 ? '' : 's'}`
                : 'Be the first to rate us!';
        }
    } catch (err) { /* stats are non-critical */ }
}

function openSiteRatingModal() {
    siteRating = 5;
    document.querySelectorAll('#siteStarPicker .star-opt').forEach(el => {
        el.className = 'fa-solid fa-star star-opt';
    });
    document.getElementById('siteRatingLabel').textContent = '5 - Excellent!';
    document.getElementById('submitSiteRatingBtn').disabled = false;
    loadSiteRatingStats();
    document.getElementById('siteRatingModalOverlay').classList.add('active');
}

function closeSiteRatingModal() {
    document.getElementById('siteRatingModalOverlay').classList.remove('active');
}

function setSiteRating(val) {
    siteRating = val;
    document.querySelectorAll('#siteStarPicker .star-opt').forEach(el => {
        el.style.opacity = parseInt(el.dataset.val) <= val ? '1' : '0.35';
    });
    document.getElementById('siteRatingLabel').textContent = ratingLabels[val];
}

async function submitSiteRating() {
    const nameEl = document.getElementById('siteReviewerName');
    const commentEl = document.getElementById('siteReviewComment');
    const name = nameEl.value.trim();

    if (!name) {
        showToast('Please enter your name before rating.', 'error');
        return;
    }

    const btn = document.getElementById('submitSiteRatingBtn');
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Sending...`;

    try {
        const res = await fetch(`${API_BASE_URL}/website-rating`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customer_name: name, rating: siteRating, comment: commentEl.value.trim() })
        });
        const data = await res.json();
        if (data.status === 'success') {
            showToast(`Thanks ${name}! Live rating is now ${data.average}/5 (${data.total} votes).`, 'success');
            nameEl.value = '';
            commentEl.value = '';
            loadSiteRatingStats();
            setTimeout(closeSiteRatingModal, 1200);
        } else {
            showToast(data.message || 'Failed to submit rating.', 'error');
        }
    } catch (err) {
        showToast('Server unreachable. Try again later.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Submit Rating`;
    }
}

// THEME TOGGLE
function initTheme() {
    const savedTheme = localStorage.getItem('nsc_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', current);
    localStorage.setItem('nsc_theme', current);
    updateThemeIcon(current);
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('#themeToggleBtn i');
    if (theme === 'dark') {
        icon.className = 'fa-solid fa-sun';
    } else {
        icon.className = 'fa-solid fa-moon';
    }
}

// TOAST NOTIFICATIONS
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}
