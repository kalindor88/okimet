// ============================================================
//  OKIMET — app.js
//  Lee productos de Firestore en tiempo real
// ============================================================
import { db } from './firebase.js';
import {
    collection, query, orderBy, onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// ─── Estado ──────────────────────────────────────────────────
let products         = [];
let categories       = ['Todos'];
let cart             = [];
let currentCategory  = 'Todos';
let searchQuery      = '';
let currentSlideIndex = 0;
let carouselInterval  = null;

const appContainer = document.getElementById('app-container');

const formatPrice = (price) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(price);

const formatBattery = (val) => {
    if (!val) return null;
    const s = String(val).trim();
    if (s.toLowerCase() === 'excelente') return s;
    if (s.endsWith('%')) return s;
    return `${s}%`;
};

// ════════════════════════════════════════════════════════════════
//  FIRESTORE — tiempo real
// ════════════════════════════════════════════════════════════════
function initFirestore() {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    onSnapshot(q, (snapshot) => {
        const raw = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        // Destacados primero, luego por fecha
        products = raw.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        const catSet = new Set(products.map(p => p.category ? p.category.trim() : '').filter(Boolean));
        categories = ['Todos', ...catSet];
        refreshCurrentView();
    }, (err) => {
        console.error('Firestore error:', err);
        appContainer.innerHTML = `
            <div style="text-align:center;padding:80px 20px;color:#86868b;">
                <p style="font-size:18px;">No se pudieron cargar los productos.</p>
                <p style="margin-top:8px;font-size:14px;">Verifica tu conexión o las reglas de Firestore.</p>
            </div>`;
    });
}

function refreshCurrentView() {
    const view  = appContainer.dataset.view  || 'home';
    const param = appContainer.dataset.param || null;
    if (view === 'home') {
        appContainer.innerHTML = HomeView();
        if (searchQuery === '' && currentCategory === 'Todos') startCarousel();
    } else if (view === 'detail') {
        appContainer.innerHTML = DetailView(param);
    }
}

// ════════════════════════════════════════════════════════════════
//  GALLERY INTERACTION
// ════════════════════════════════════════════════════════════════
window.setGalleryMain = (url, thumb) => {
    const mainImg = document.getElementById('gallery-main-img');
    if (mainImg) {
        mainImg.style.opacity = '0';
        setTimeout(() => { mainImg.src = url; mainImg.style.opacity = '1'; }, 150);
    }
    document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
    if (thumb) thumb.classList.add('active');
};

// ─── LIGHTBOX ──────────────────────────────────────────────
function openLightbox(src) {
    let lb = document.getElementById('img-lightbox');
    if (!lb) {
        lb = document.createElement('div');
        lb.id = 'img-lightbox';
        lb.className = 'lightbox';
        lb.innerHTML = '';
        const closeBtn = document.createElement('button');
        closeBtn.id = 'lightbox-close-btn';
        closeBtn.textContent = '✕';
        closeBtn.style.cssText = 'position:absolute;top:20px;right:24px;background:rgba(255,255,255,0.15);border:none;color:white;font-size:22px;width:44px;height:44px;border-radius:50%;cursor:pointer;z-index:1;';
        closeBtn.addEventListener('click', closeLightbox);
        const img = document.createElement('img');
        img.id = 'lightbox-img';
        img.alt = 'Zoom';
        img.style.cssText = 'max-width:92vw;max-height:92vh;object-fit:contain;border-radius:8px;pointer-events:none;box-shadow:0 24px 80px rgba(0,0,0,0.8);';
        lb.appendChild(closeBtn);
        lb.appendChild(img);
        lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
        document.body.appendChild(lb);
    }
    document.getElementById('lightbox-img').src = src;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeLightbox() {
    const lb = document.getElementById('img-lightbox');
    if (lb) lb.classList.remove('open');
    document.body.style.overflow = '';
}
window.openLightbox  = openLightbox;
window.closeLightbox = closeLightbox;

// Delegated click — funciona sin importar cómo se renderizó el HTML
document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'gallery-main-img') {
        openLightbox(e.target.src);
    }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

// ════════════════════════════════════════════════════════════════
//  CAROUSEL
// ════════════════════════════════════════════════════════════════
window.nextSlide = () => {
    const total = Math.min(10, products.length);
    currentSlideIndex = (currentSlideIndex + 1) % total;
    updateCarouselUI(); resetCarouselInterval();
};
window.prevSlide = () => {
    const total = Math.min(10, products.length);
    currentSlideIndex = (currentSlideIndex - 1 + total) % total;
    updateCarouselUI(); resetCarouselInterval();
};
window.goToSlide = (index) => { currentSlideIndex = index; updateCarouselUI(); resetCarouselInterval(); };

const updateCarouselUI = () => {
    document.querySelectorAll('.carousel-slide').forEach((s, i) => s.classList.toggle('active', i === currentSlideIndex));
    document.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('active', i === currentSlideIndex));
};
const startCarousel = () => {
    if (carouselInterval) clearInterval(carouselInterval);
    carouselInterval = setInterval(() => {
        if (products.length === 0) return;
        currentSlideIndex = (currentSlideIndex + 1) % Math.min(10, products.length);
        updateCarouselUI();
    }, 5000);
};
const resetCarouselInterval = () => startCarousel();
const stopCarousel = () => { if (carouselInterval) clearInterval(carouselInterval); };

// ════════════════════════════════════════════════════════════════
//  WHATSAPP
// ════════════════════════════════════════════════════════════════
window.openWhatsappCheckout = (items, productUrl = null) => {
    if (!items || items.length === 0) return;
    let message = 'Hola, quiero comprar en OKIMET:\n';
    let total = 0;
    items.forEach(item => {
        const p = products.find(prod => prod.id === item.id);
        if (!p) return;
        total += p.price * item.qty;
        let extras = p.storage ? ` - ${p.storage}` : '';
        if (p.batteryHealth && p.batteryHealth !== 'Excelente') extras += ` (Bat: ${formatBattery(p.batteryHealth)})`;
        message += `\n📱 Producto: ${p.model}${extras}\n💰 Precio: ${formatPrice(p.price)}\n🔢 Cantidad: ${item.qty}\n`;
    });
    if (items.length > 1) message += `\n💵 Total: ${formatPrice(total)}\n`;
    if (productUrl) message += `\n🔗 Ver producto: ${productUrl}\n`;
    message += '\nPor favor indícame disponibilidad. ¡Gracias!';
    window.open(`https://wa.me/573004561433?text=${encodeURIComponent(message)}`, '_blank');
};
window.buyNow = (productId) => {
    const productUrl = `${window.location.origin}${window.location.pathname}#product/${productId}`;
    openWhatsappCheckout([{ id: productId, qty: 1 }], productUrl);
};

// ════════════════════════════════════════════════════════════════
//  VIEWS
// ════════════════════════════════════════════════════════════════
const HomeView = () => {
    let html = '';

    // ── Carousel ─────────────────────────────────────────────
    if (searchQuery === '' && currentCategory === 'Todos' && products.length > 0) {
        const carouselProducts = products.slice(0, 10);
        html += `<div class="carousel-container animate-view">`;
        carouselProducts.forEach((p, idx) => {
            const img = (p.images && p.images[0]) ? p.images[0] : p.image;
            html += `
                <div class="carousel-slide ${idx === currentSlideIndex ? 'active' : ''}">
                    <div class="carousel-content">
                        <h1>${p.model}</h1>
                        <h2>${p.subtitle || ''}</h2>
                        <div style="display:flex;justify-content:center;gap:16px;">
                            <a href="#" class="btn" onclick="navigateTo('detail','${p.id}')">Más información</a>
                            <button class="btn" onclick="buyNow('${p.id}')">Comprar</button>
                        </div>
                    </div>
                    <div class="carousel-img-container">
                        <img src="${img}" alt="${p.model}">
                    </div>
                </div>`;
        });
        html += `
            <button class="carousel-btn prev" onclick="prevSlide()">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <button class="carousel-btn next" onclick="nextSlide()">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
            </button>
            <div class="carousel-dots">`;
        carouselProducts.forEach((_, idx) => {
            html += `<div class="dot ${idx === currentSlideIndex ? 'active' : ''}" onclick="goToSlide(${idx})"></div>`;
        });
        html += `</div></div>`;
    }

    // ── Product Section ───────────────────────────────────────
    html += `<section class="product-section animate-view" style="animation-delay:0.1s;animation-fill-mode:both;">`;

    if (searchQuery === '') {
        html += `<div class="category-nav">`;
        categories.forEach(cat => {
            html += `<button class="category-btn ${cat === currentCategory ? 'active' : ''}" onclick="setCategory('${cat}')">${cat}</button>`;
        });
        html += `</div>`;
    } else {
        html += `<h3 style="text-align:center;margin-bottom:30px;">Resultados: "${searchQuery}"</h3>`;
    }

    html += `<div class="product-grid">`;

    let filtered = products;
    if (searchQuery !== '') {
        filtered = products.filter(p =>
            p.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.description || '').toLowerCase().includes(searchQuery.toLowerCase())
        );
    } else if (currentCategory !== 'Todos') {
        filtered = products.filter(p => p.category && p.category.trim() === currentCategory);
    }

    if (products.length === 0) {
        html += `<p style="grid-column:1/-1;text-align:center;padding:80px 40px;color:var(--text-sec)">
            <span style="display:inline-block;margin-bottom:12px;font-size:32px;">⏳</span><br>Cargando productos...
        </p>`;
    } else if (filtered.length === 0) {
        html += `<p style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-sec)">No se encontraron productos.</p>`;
    } else {
        filtered.forEach(p => {
            const img = (p.images && p.images[0]) ? p.images[0] : p.image;
            let specs = '';
            if (p.storage)       specs += `<div class="spec-item"><span class="spec-label">Almacenamiento</span><span class="spec-value">${p.storage}</span></div>`;
            if (p.batteryHealth) specs += `<div class="spec-item"><span class="spec-label">Batería</span><span class="spec-value">${formatBattery(p.batteryHealth)}</span></div>`;
            if (p.condition)     specs += `<div class="spec-item"><span class="spec-label">Estado</span><span class="spec-value">${p.condition}</span></div>`;

            html += `
                <div class="product-card" onclick="navigateTo('detail','${p.id}')" style="cursor:pointer;">
                    ${p.featured ? `<span class="featured-badge">Destacado</span>` : ''}
                    <img src="${img || ''}" alt="${p.model}"
                         onerror="this.src='https://placehold.co/300x300/fbfbfd/86868b?text=${encodeURIComponent(p.model)}'">
                    <div>
                        <h4 class="product-name">${p.model}</h4>
                        ${specs ? `<div class="product-specs">${specs}</div>` : ''}
                        <p class="product-price">${formatPrice(p.price)}</p>
                        <button class="btn" onclick="event.stopPropagation();addToCart('${p.id}')">Agregar al Carrito</button>
                    </div>
                </div>`;
        });
    }

    html += `</div></section>`;
    return html;
};

// ─── DETAIL VIEW — estilo eBay ────────────────────────────────
const DetailView = (productId) => {
    const p = products.find(prod => prod.id === productId);
    if (!p) return HomeView();

    // Imágenes
    const allImages = (p.images && p.images.length > 0) ? p.images : (p.image ? [p.image] : []);
    const mainImage = allImages[0] || '';
    const placeholder = `https://placehold.co/600x600/fbfbfd/86868b?text=${encodeURIComponent(p.model)}`;

    // Estado badge
    const cond = (p.condition || '').toLowerCase();
    const condStyle = cond.includes('nuevo sellado') ? 'background:#e8f5e9;color:#2e7d32;' :
                      cond.includes('open box')      ? 'background:#e3f2fd;color:#1565c0;' :
                                                       'background:#f5f5f5;color:#555;';

    // Specs — sin emojis, estilo Mac Center / eBay
    let specsHtml = '';
    if (p.model)         specsHtml += `<tr><td>Modelo</td><td>${p.model}</td></tr>`;
    if (p.storage)       specsHtml += `<tr><td>Almacenamiento</td><td>${p.storage}</td></tr>`;
    if (p.batteryHealth) specsHtml += `<tr><td>Salud de batería</td><td>${formatBattery(p.batteryHealth)}</td></tr>`;
    if (p.condition)     specsHtml += `<tr><td>Estado</td><td>${p.condition}</td></tr>`;
    if (p.category)      specsHtml += `<tr><td>Categoría</td><td>${p.category}</td></tr>`;

    // Thumbnails
    let thumbsHtml = '';
    if (allImages.length > 1) {
        thumbsHtml = `<div class="gallery-thumbs-row">`;
        allImages.forEach((url, idx) => {
            thumbsHtml += `
                <img src="${url}" alt="Foto ${idx + 1}"
                     class="gallery-thumb ${idx === 0 ? 'active' : ''}"
                     onclick="setGalleryMain('${url}', this)"
                     onerror="this.style.display='none'">`;
        });
        thumbsHtml += `</div>`;
    }

    // Productos relacionados (misma categoría, excluyendo el actual)
    const related = products
        .filter(r => r.id !== p.id && (r.category === p.category || r.category === 'Accesorios'))
        .slice(0, 4);
    // Si hay pocos, completar con otros
    if (related.length < 4) {
        products.filter(r => r.id !== p.id && !related.find(x => x.id === r.id))
                .slice(0, 4 - related.length)
                .forEach(r => related.push(r));
    }
    const relatedHtml = related.length > 0 ? `
        <section class="related-section">
            <h2 class="related-title">También te puede interesar</h2>
            <div class="related-grid">
                ${related.map(r => {
                    const rImg = (r.images && r.images[0]) ? r.images[0] : r.image;
                    return `
                    <div class="related-card" onclick="navigateTo('detail','${r.id}')">
                        <div class="related-img-wrap">
                            <img src="${rImg || ''}" alt="${r.model}"
                                 onerror="this.src='https://placehold.co/200x200/fbfbfd/86868b?text=${encodeURIComponent(r.model)}'">
                        </div>
                        <div class="related-info">
                            <p class="related-name">${r.model}${r.storage ? ' ' + r.storage : ''}</p>
                            <p class="related-price">${formatPrice(r.price)}</p>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        </section>` : '';

    return `
        <div class="detail-page animate-view">
            <button class="detail-back-btn" onclick="navigateTo('home')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                Volver a la tienda
            </button>

            <div class="detail-layout">
                <!-- Galería de fotos -->
                <div class="detail-gallery">
                    <div class="gallery-main-wrap">
                        <img id="gallery-main-img"
                             src="${mainImage || placeholder}"
                             alt="${p.model}"
                             class="gallery-main-img"
                             onerror="this.src='${placeholder}'"
                             style="cursor:zoom-in; transition: opacity 0.15s ease;">
                    </div>
                    ${thumbsHtml}
                </div>

                <!-- Info del producto -->
                <div class="detail-info-section">
                    <span class="detail-category-tag">${p.category || ''}</span>
                    <h1 class="detail-title">${p.model}${p.storage ? ' ' + p.storage : ''}</h1>
                    ${p.condition ? `<span class="detail-condition-badge" style="${condStyle}">${p.condition}</span>` : ''}

                    <div class="detail-price-block">
                        <div class="detail-price-label">Precio</div>
                        <div class="detail-price-value">${formatPrice(p.price)}</div>
                    </div>

                    ${specsHtml ? `
                    <table class="detail-specs-table">
                        <tbody>${specsHtml}</tbody>
                    </table>` : ''}

                    ${p.description ? `<p class="detail-description">${p.description}</p>` : ''}

                    <div class="detail-cta-buttons">
                        <button class="btn-whatsapp-cta" onclick="buyNow('${p.id}')">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                            Comprar por WhatsApp
                        </button>
                        <button class="btn-cart-cta" onclick="addToCart('${p.id}')">
                            🛒 Agregar al carrito
                        </button>
                    </div>
                </div>
            </div>
        </div>
        ${relatedHtml}`;
};

const CheckoutView = () => {
    if (cart.length === 0) return `
        <div class="carousel-container animate-view" style="height:400px;display:flex;flex-direction:column;">
            <h2>Tu carrito está vacío</h2>
            <button class="btn" style="margin-top:20px;" onclick="navigateTo('home')">Ir a Comprar</button>
        </div>`;
    let html = `
        <div class="detail-view animate-view" style="flex-direction:column;align-items:flex-start;max-width:600px;margin:0 auto;">
            <h1>Checkout OKIMET</h1>
            <div style="width:100%;margin-top:20px;">`;
    cart.forEach(item => {
        const p = products.find(prod => prod.id === item.id);
        const extras = p?.storage ? ` (${p.storage})` : '';
        html += `
            <div style="display:flex;justify-content:space-between;margin-bottom:10px;border-bottom:1px solid var(--border-color);padding-bottom:10px;">
                <span>${item.qty}x ${p?.model || '?'}${extras}</span>
                <span>${formatPrice((p?.price || 0) * item.qty)}</span>
            </div>`;
    });
    const total = cart.reduce((acc, item) => {
        const p = products.find(prod => prod.id === item.id);
        return acc + (p?.price || 0) * item.qty;
    }, 0);
    html += `
                <div style="display:flex;justify-content:space-between;margin-top:20px;font-size:24px;font-weight:bold;">
                    <span>Total:</span><span>${formatPrice(total)}</span>
                </div>
                <button class="btn" style="width:100%;margin-top:30px;padding:16px;background:var(--text-main);" onclick="processPayment()">Confirmar Compra</button>
            </div>
        </div>`;
    return html;
};

// ════════════════════════════════════════════════════════════════
//  ROUTER
// ════════════════════════════════════════════════════════════════
window.navigateTo = (view, param = null) => {
    window.scrollTo(0, 0); stopCarousel();
    if (view === 'home' && param !== 'preserveSearch') {
        searchQuery = ''; document.getElementById('search-input').value = '';
        currentCategory = 'Todos';
    }
    appContainer.dataset.view  = view;
    appContainer.dataset.param = param || '';
    // Actualizar hash de URL para compartir productos
    if (view === 'detail' && param) {
        history.replaceState(null, '', `#product/${param}`);
    } else if (view === 'home') {
        history.replaceState(null, '', window.location.pathname);
    }
    if (view === 'home' || view === 'home_preserve') {
        appContainer.innerHTML = HomeView();
        if (searchQuery === '' && currentCategory === 'Todos') { currentSlideIndex = 0; startCarousel(); }
    } else if (view === 'detail') {
        appContainer.innerHTML = DetailView(param);
    } else if (view === 'checkout') {
        appContainer.innerHTML = CheckoutView(); closeCart();
    }
};

window.setCategory = (category) => { currentCategory = category; navigateTo('home', 'preserveSearch'); };

window.processPayment = () => {
    openWhatsappCheckout(cart); cart = []; updateCartUI(); stopCarousel();
    appContainer.innerHTML = `
        <div class="carousel-container animate-view" style="height:500px;display:flex;flex-direction:column;">
            <h1>¡Perfecto! Completemos tu pedido.</h1>
            <p style="margin-top:20px;font-size:18px;color:var(--text-sec)">Hemos abierto WhatsApp para que converses con nosotros.</p>
            <button class="btn" onclick="navigateTo('home')" style="margin-top:40px;">Volver a la tienda</button>
        </div>`;
};

document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim(); stopCarousel();
    appContainer.dataset.view = 'home'; appContainer.innerHTML = HomeView();
});

// ════════════════════════════════════════════════════════════════
//  PDF CATALOG EXPORT
// ════════════════════════════════════════════════════════════════
window.downloadCatalogPDF = () => {
    try {
        if (products.length === 0) {
            alert("Aun no hay productos en la tienda o no han cargado completamente.");
            return;
        }
        if (!window.jspdf) {
            alert("Error crítico: las utilidades para crear PDFs no están cargadas. Intenta recargar la página.");
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        // Header
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("Catálogo - OKIMET", 14, 20);
        
        const currentDate = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100);
        doc.text(`Actualizado: ${currentDate}`, 14, 28);

        // Prepare table data
        const tableColumn = ["Modelo", "Categoría", "Capacidad", "Batería", "Estado", "Precio"];
        const tableRows = [];

        products.forEach(p => {
            const productData = [
                p.model || 'N/A',
                p.category || 'N/A',
                p.storage || 'N/A',
                p.batteryHealth ? formatBattery(p.batteryHealth) : 'N/A',
                p.condition || 'N/A',
                formatPrice(p.price)
            ];
            tableRows.push(productData);
        });

        if (typeof doc.autoTable !== 'function') {
            alert("Error crítico: extensión de tablas no cargada.");
            return;
        }

        // Generate table
        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 35,
            theme: 'grid',
            headStyles: { fillColor: [41, 151, 255], textColor: 255 },
            styles: { fontSize: 9, cellPadding: 3 },
            alternateRowStyles: { fillColor: [245, 245, 247] }
        });

        doc.save("Catalogo_OKIMET.pdf");
    } catch(err) {
        alert("Ocurrió un error al procesar el PDF: " + err.message);
        console.error(err);
    }
};


// ════════════════════════════════════════════════════════════════
//  CART
// ════════════════════════════════════════════════════════════════
window.addToCart = (productId) => {
    const existing = cart.find(item => item.id === productId);
    if (existing) { existing.qty += 1; } else { cart.push({ id: productId, qty: 1 }); }
    updateCartUI(); openCart();
};
window.updateQty = (productId, delta) => {
    const item = cart.find(i => i.id === productId);
    if (item) { item.qty += delta; if (item.qty <= 0) cart = cart.filter(i => i.id !== productId); }
    updateCartUI();
};
const updateCartUI = () => {
    const badge = document.getElementById('cart-badge');
    const total = cart.reduce((acc, item) => acc + item.qty, 0);
    badge.textContent = total === 0 ? '' : total;
    badge.style.display = total === 0 ? 'none' : 'flex';
    const cartItems = document.getElementById('cart-items');
    const cartTotalEl = document.getElementById('cart-total-price');
    if (cart.length === 0) {
        cartItems.innerHTML = `<p style="text-align:center;color:var(--text-sec);margin-top:40px;">Tu carrito está vacío.</p>`;
        cartTotalEl.textContent = '$ 0 COP'; return;
    }
    let html = ''; let totalPrice = 0;
    cart.forEach(item => {
        const p = products.find(prod => prod.id === item.id);
        if (!p) return;
        const img = (p.images && p.images[0]) ? p.images[0] : p.image;
        totalPrice += p.price * item.qty;
        const extras = p.storage ? ` - ${p.storage}` : '';
        html += `
            <div class="cart-item">
                <img src="${img || ''}" alt="${p.model}" onerror="this.src='https://placehold.co/60x60/fbfbfd/86868b?text=?'">
                <div class="cart-item-info">
                    <div class="cart-item-title">${p.model}${extras}</div>
                    <div class="cart-item-price">${formatPrice(p.price)}</div>
                    <div class="cart-item-controls">
                        <button onclick="updateQty('${p.id}',-1)">-</button>
                        <span>${item.qty}</span>
                        <button onclick="updateQty('${p.id}',1)">+</button>
                    </div>
                </div>
            </div>`;
    });
    cartItems.innerHTML = html;
    cartTotalEl.textContent = formatPrice(totalPrice);
};

const cartDrawer = document.getElementById('cart-drawer');
const overlay    = document.getElementById('cart-overlay');
const openCart   = () => { cartDrawer.classList.add('open'); overlay.classList.add('open'); };
const closeCart  = () => { cartDrawer.classList.remove('open'); overlay.classList.remove('open'); };

document.getElementById('cart-button').addEventListener('click', openCart);
document.getElementById('close-cart').addEventListener('click', closeCart);
overlay.addEventListener('click', closeCart);
document.getElementById('nav-home').addEventListener('click', (e) => { e.preventDefault(); navigateTo('home'); });
document.getElementById('nav-logo').addEventListener('click', (e) => { e.preventDefault(); navigateTo('home'); });
document.getElementById('nav-pdf-catalog').addEventListener('click', (e) => { e.preventDefault(); downloadCatalogPDF(); });
document.getElementById('checkout-btn').addEventListener('click', (e) => { e.preventDefault(); navigateTo('checkout'); });

// ════════════════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════════════════
updateCartUI();

// Hash routing: si la URL tiene #product/ID abrimos ese producto al cargar
const initialHash = window.location.hash.replace('#', '');
if (initialHash.startsWith('product/')) {
    const initialProductId = initialHash.replace('product/', '');
    appContainer.dataset.view  = 'detail';
    appContainer.dataset.param = initialProductId;
} else {
    appContainer.dataset.view = 'home';
}

appContainer.innerHTML = `
    <div style="display:flex;justify-content:center;align-items:center;min-height:60vh;">
        <div style="text-align:center;color:var(--text-sec);">
            <div style="width:32px;height:32px;border:2px solid #e5e5ea;border-top-color:#2997ff;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 16px;"></div>
            <p>Cargando tienda...</p>
        </div>
    </div>
    <style>@keyframes spin{to{transform:rotate(360deg);}}</style>`;
initFirestore();
