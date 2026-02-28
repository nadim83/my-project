let isAdminLoggedIn = false;
let currentItem = null;
let currentProductPrice = 0;

window.onload = () => { fetchProducts(); };

function fetchProducts() {
    db.collection("products").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
        const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderCategoryFilter(products);
        renderProducts(products);
        renderAdminProductManage(products);
    });
}

function renderCategoryFilter(products) {
    const bar = document.getElementById('category-filter-bar');
    const categories = ['All', ...new Set(products.map(p => p.category))];
    bar.innerHTML = categories.map(cat => `
        <button onclick="filterByCategory('${cat}')" class="filter-btn" style="background: rgba(255,255,255,0.1); color: white; border: 1px solid #6366f1; padding: 6px 18px; border-radius: 20px; cursor: pointer; transition: 0.3s; font-size: 13px;">${cat}</button>
    `).join('');
}

function filterByCategory(cat) {
    const sections = document.getElementsByClassName('cat-section');
    for (let s of sections) {
        const title = s.querySelector('h2').innerText;
        s.style.display = (cat === 'All' || title.includes(cat)) ? "block" : "none";
    }
}

function renderProducts(products) {
    const container = document.getElementById('category-container');
    container.innerHTML = "";
    const categories = [...new Set(products.map(p => p.category))];
    categories.forEach(cat => {
        const catProducts = products.filter(p => p.category === cat);
        const sectionHTML = `
            <div class="cat-section" style="margin-bottom: 40px;">
                <h2 style="color: white; margin-bottom: 15px; border-left: 5px solid #6366f1; padding-left: 15px;">📂 ${cat}</h2>
                <div class="product-grid">
                    ${catProducts.map(p => `
                        <div class="p-card">
                            <img src="${p.image}">
                            <h3>${p.name}</h3>
                            <div class="p-price">৳${p.price}</div>
                            <button class="btn-buy" onclick="openModal('${p.name}', '${p.price}')">Buy Now</button>
                        </div>
                    `).join('')}
                </div>
            </div>`;
        container.insertAdjacentHTML('beforeend', sectionHTML);
    });
}

// অ্যাডমিন প্যানেলে ছবিসহ প্রোডাক্ট লিস্ট
function renderAdminProductManage(products) {
    const list = document.getElementById('admin-product-list');
    if(!list) return;
    list.innerHTML = products.map(p => `
        <div style="background: rgba(255, 255, 255, 0.08); padding: 12px; border-radius: 15px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; border: 1px solid rgba(255, 255, 255, 0.1);">
            <div style="display: flex; align-items: center; gap: 12px;">
                <img src="${p.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 10px; border: 1px solid #6366f1;">
                <div>
                    <p style="margin:0; font-weight: 700; color: white; font-size: 14px;">${p.name}</p>
                    <p style="margin: 2px 0 0; color: #818cf8; font-size: 13px;">৳${p.price}</p>
                </div>
            </div>
            <div style="display: flex; gap: 8px;">
                <button onclick="editPrice('${p.id}', '${p.price}')" style="background: #6366f1; color: white; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer;">✎</button>
                <button onclick="deleteProduct('${p.id}')" style="background: #f43f5e; color: white; border: none; width: 32px; height: 32px; border-radius: 8px; cursor: pointer;">✕</button>
            </div>
        </div>
    `).join('') || "<p style='color: #94a3b8; text-align: center;'>No products.</p>";
}

function deleteProduct(id) {
    if(confirm("Delete this product?")) db.collection("products").doc(id).delete();
}

function editPrice(id, oldPrice) {
    let newPrice = prompt("Enter new price:", oldPrice);
    if(newPrice) db.collection("products").doc(id).update({ price: newPrice });
}

function saveProduct() {
    const name = document.getElementById('p-name').value;
    const price = document.getElementById('p-price').value;
    const cat = document.getElementById('p-category').value.trim() || "Others";
    const imgFile = document.getElementById('p-image').files[0];
    if(!name || !price || !imgFile) return alert("Fill all fields!");

    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 400; 
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scaleSize;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            db.collection("products").add({
                name, price, category: cat, image: canvas.toDataURL('image/jpeg', 0.7), createdAt: new Date()
            }).then(() => alert("Published!"));
        };
    };
    reader.readAsDataURL(imgFile);
}

function searchProduct() {
    let input = document.getElementById('search-input').value.toLowerCase();
    let cards = document.getElementsByClassName('p-card');
    for (let i = 0; i < cards.length; i++) {
        let name = cards[i].getElementsByTagName('h3')[0].innerText.toLowerCase();
        cards[i].style.display = name.includes(input) ? "block" : "none";
    }
}

function openModal(name, price) {
    currentItem = name; currentProductPrice = parseInt(price);
    document.getElementById('modal-product-name').innerText = name;
    document.getElementById('modal-price-tag').innerText = "Price: ৳" + price;
    document.getElementById('order-modal').style.display = "flex";
    updateTotalPrice();
}
function closeModal() { document.getElementById('order-modal').style.display = "none"; }
function updateTotalPrice() {
    let q = document.getElementById('cust-qty').value || 1;
    document.getElementById('total-calc-price').innerText = "Total: ৳" + (currentProductPrice * q);
}

function confirmOrder() {
    const n = document.getElementById('cust-name').value;
    const p = document.getElementById('cust-phone').value;
    const a = document.getElementById('cust-address').value;
    const q = document.getElementById('cust-qty').value;
    if(!n || !p || !a) return alert("Please fill all details!");
    const total = currentProductPrice * q;
    db.collection("orders").add({
        item: currentItem, customer: n, phone: p, address: a, qty: q, total, completed: false, date: new Date().toLocaleString()
    }).then(() => {
        new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3').play();
        generateReceipt(n, p, a, currentItem, q, total);
        closeModal();
    });
}

// প্রিমিয়াম রিসিট ডিজাইন
function generateReceipt(name, phone, address, item, qty, total) {
    const modal = document.getElementById('receipt-modal');
    const content = document.getElementById('receipt-content');
    content.style.padding = "25px"; content.style.borderRadius = "20px";
    content.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <div style="background: #10b981; width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 10px;">
                <span style="color: white; font-size: 25px;">✓</span>
            </div>
            <h2 style="margin: 0; color: #1e293b; font-size: 20px;">Order Successful!</h2>
        </div>
        <div style="background: #f8fafc; border-radius: 12px; padding: 15px; margin-bottom: 20px; font-size: 14px;">
            <p style="margin: 5px 0;"><strong>Customer:</strong> ${name}</p>
            <p style="margin: 5px 0;"><strong>Product:</strong> ${item}</p>
            <p style="margin: 5px 0;"><strong>Quantity:</strong> ${qty}</p>
            <h3 style="text-align: right; color: #6366f1; border-top: 1px dashed #ccc; padding-top: 10px; margin-top: 10px;">Total: ৳${total}</h3>
        </div>
        <div style="display: flex; gap: 10px;">
            <button onclick="window.print()" style="flex: 1; background: #6366f1; color: white; border: none; padding: 12px; border-radius: 10px; cursor: pointer; font-weight: bold;">Print</button>
            <button onclick="location.reload()" style="flex: 1; background: #e2e8f0; color: #475569; border: none; padding: 12px; border-radius: 10px; cursor: pointer; font-weight: bold;">Close</button>
        </div>
    `;
    modal.style.display = 'flex';
}

function toggleView(view) {
    if (view === 'admin' && !isAdminLoggedIn) {
        let pass = prompt("Admin Password:");
        if(pass === "admin123") { isAdminLoggedIn = true; renderOrders(); } else { return alert("Wrong Password!"); }
    }
    document.getElementById('user-view').classList.toggle('hidden', view !== 'user');
    document.getElementById('admin-view').classList.toggle('hidden', view !== 'admin');
}

function renderOrders() {
    const box = document.getElementById('admin-orders');
    db.collection("orders").orderBy("date", "desc").onSnapshot((snapshot) => {
        box.innerHTML = snapshot.docs.map(doc => {
            const o = doc.data();
            return `<div style="background:white; padding:12px; margin-bottom:10px; border-radius:10px; color:#333; border-left: 5px solid #6366f1;">
                <strong>📦 ${o.item} (${o.qty} pc)</strong><br>
                <small>${o.customer} - ${o.phone}</small><br>
                <button onclick="db.collection('orders').doc('${doc.id}').delete()" style="margin-top:8px; background:#fee2e2; color:#ef4444; border:none; padding:4px 8px; border-radius:4px; cursor:pointer;">Delete Order</button>
            </div>`;
        }).join('') || "No orders.";
    });
}