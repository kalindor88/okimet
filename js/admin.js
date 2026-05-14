// ============================================================
//  OKIMET Admin Panel — admin.js
//  Firebase Auth + Firestore + Cloudinary (galería + destacado)
// ============================================================
import { db, auth } from './firebase.js';
import {
    signInWithEmailAndPassword, signOut, onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
    collection, doc, addDoc, setDoc, deleteDoc,
    onSnapshot, query, orderBy, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// ─── DOM ─────────────────────────────────────────────────────
const loginScreen     = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm       = document.getElementById('login-form');
const loginError      = document.getElementById('login-error');
const btnLogin        = document.getElementById('btn-login');
const btnLogout       = document.getElementById('btn-logout');
const statTotal       = document.getElementById('stat-total');
const statCategories  = document.getElementById('stat-categories');
const statMaxPrice    = document.getElementById('stat-max-price');
const statMinPrice    = document.getElementById('stat-min-price');
const statInventoryValue = document.getElementById('stat-inventory-value');
const migrateBanner   = document.getElementById('migrate-banner');
const btnMigrate      = document.getElementById('btn-migrate');
const btnAddProduct   = document.getElementById('btn-add-product');
const tableLoading    = document.getElementById('table-loading');
const productsTable   = document.getElementById('products-table');
const productsTbody   = document.getElementById('products-tbody');
const emptyState      = document.getElementById('empty-state');
const modalOverlay    = document.getElementById('product-modal-overlay');
const modalTitle      = document.getElementById('modal-title');
const modalClose      = document.getElementById('modal-close');
const btnCancel       = document.getElementById('btn-cancel');
const btnSave         = document.getElementById('btn-save');
const btnSaveText     = document.getElementById('btn-save-text');
const fId             = document.getElementById('product-id');
const fModel          = document.getElementById('f-model');
const fCategory       = document.getElementById('f-category');
const fPrice          = document.getElementById('f-price');
const fStorage        = document.getElementById('f-storage');
const fCondition      = document.getElementById('f-condition');
const fBattery        = document.getElementById('f-battery');
const fSubtitle       = document.getElementById('f-subtitle');
const fDescription    = document.getElementById('f-description');
const fFeatured       = document.getElementById('f-featured');
const fImageUrl       = document.getElementById('f-image-url');
const imgPreview      = document.getElementById('img-preview');
const imgPreviewField = document.getElementById('img-preview-field');
const btnUploadPhoto  = document.getElementById('btn-upload-photo');
const btnClearImg     = document.getElementById('btn-clear-img');
const btnAddGallery   = document.getElementById('btn-add-gallery');
const galleryPreview  = document.getElementById('gallery-preview');
const confirmOverlay  = document.getElementById('confirm-overlay');
const confirmMessage  = document.getElementById('confirm-message');
const btnConfirmCancel  = document.getElementById('btn-confirm-cancel');
const btnConfirmDelete  = document.getElementById('btn-confirm-delete');
const toastContainer  = document.getElementById('toast-container');

// ─── Estado ──────────────────────────────────────────────────
let products       = [];
let unsubscribe    = null;
let editingId      = null;
let deleteResolver = null;
let galleryImages  = []; // URLs de fotos adicionales

// ─── Datos de ejemplo ─────────────────────────────────────────
const SAMPLE_PRODUCTS = [
    {
        model: 'iPhone 13 Pro', category: 'iPhone 13', storage: '128GB',
        batteryHealth: '87%', condition: 'Usado, leves marcas',
        subtitle: 'Como de costumbre, extraordinario.', price: 2900000, featured: false,
        image: 'https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_13__gnwdyqfq7i2y_large.png',
        images: ['https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_13__gnwdyqfq7i2y_large.png'],
        description: 'Equipo seminuevo en gran condición. Funcionamiento 100% verificado.'
    },
    {
        model: 'iPhone 13 Pro', category: 'iPhone 13', storage: '256GB',
        batteryHealth: '92%', condition: 'Como nuevo, impecable',
        subtitle: 'Como de costumbre, extraordinario.', price: 3100000, featured: false,
        image: 'https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_13__gnwdyqfq7i2y_large.png',
        images: ['https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_13__gnwdyqfq7i2y_large.png'],
        description: 'Equipo seminuevo en excelente estado estético y funcional.'
    },
    {
        model: 'iPhone 15 Pro', category: 'iPhone 15', storage: '256GB',
        batteryHealth: '99%', condition: 'Open Box',
        subtitle: 'Titanio. Tan fuerte. Tan ligero. Tan Pro.', price: 5299000, featured: true,
        image: 'https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_15_pro__bpnjhcrxofqu_large.png',
        images: ['https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_15_pro__bpnjhcrxofqu_large.png'],
        description: 'Equipo casi nuevo. Se sacó de su caja para exhibición.'
    },
    {
        model: 'iPhone 14', category: 'iPhone 14', storage: '128GB',
        batteryHealth: '85%', condition: 'Usado, buen estado',
        subtitle: 'Lleno de maravillas.', price: 3200000, featured: false,
        image: 'https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_14__cjgvgyn9cquu_large.png',
        images: ['https://www.apple.com/v/iphone/home/bu/images/overview/select/iphone_14__cjgvgyn9cquu_large.png'],
        description: 'El iPhone 14 funciona increíble. Muestra mínimos detalles de uso.'
    },
    {
        model: 'AirPods Pro', category: 'Accesorios', storage: null,
        batteryHealth: 'Excelente', condition: 'Nuevo Sellado',
        subtitle: 'Magia en tus oídos.', price: 1199000, featured: false,
        image: 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MTJV3?wid=1144&hei=1144&fmt=jpeg&qlt=90&.v=1694014871985',
        images: ['https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MTJV3?wid=1144&hei=1144&fmt=jpeg&qlt=90&.v=1694014871985'],
        description: 'Cancelación Activa de Ruido de nivel superior.'
    }
];

// ════════════════════════════════════════════════════════════════
//  TOAST
// ════════════════════════════════════════════════════════════════
function showToast(message, type = 'info', duration = 3500) {
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('hide');
        toast.addEventListener('animationend', () => toast.remove());
    }, duration);
}

// ════════════════════════════════════════════════════════════════
//  CONFIRM DIALOG
// ════════════════════════════════════════════════════════════════
function showConfirm(productName) {
    confirmMessage.textContent = `¿Eliminar "${productName}"? Esta acción no se puede deshacer.`;
    confirmOverlay.classList.add('open');
    return new Promise((resolve) => { deleteResolver = resolve; });
}
btnConfirmCancel.addEventListener('click', () => {
    confirmOverlay.classList.remove('open');
    if (deleteResolver) deleteResolver(false); deleteResolver = null;
});
btnConfirmDelete.addEventListener('click', () => {
    confirmOverlay.classList.remove('open');
    if (deleteResolver) deleteResolver(true); deleteResolver = null;
});

// ════════════════════════════════════════════════════════════════
//  CLOUDINARY — Foto principal
// ════════════════════════════════════════════════════════════════
const CLOUDINARY_CONFIG = {
    cloudName: 'dexeiafbk', uploadPreset: 'ml_default',
    folder: 'okimet-products', resourceType: 'image',
    maxFileSize: 8000000, language: 'es',
    styles: { palette: {
        window: '#13131a', windowBorder: '#2997ff', tabIcon: '#2997ff',
        menuIcons: '#a1a1aa', textDark: '#f5f5f7', textLight: '#f5f5f7',
        link: '#2997ff', action: '#2997ff', inactiveTabIcon: '#52525b',
        error: '#ff453a', inProgress: '#2997ff', complete: '#30d158', sourceBg: '#1c1c26'
    }}
};

const mainWidget = window.cloudinary.createUploadWidget(
    { ...CLOUDINARY_CONFIG, sources: ['local', 'camera'], multiple: false },
    (error, result) => {
        if (error) { showToast('Error al subir la imagen.', 'error'); return; }
        if (result && result.event === 'success') {
            const url = result.info.secure_url;
            fImageUrl.value     = url;
            imgPreview.src      = url;
            imgPreviewField.style.display = 'block';
            btnUploadPhoto.innerHTML = '<span style="font-size:22px;">✅</span><span>Foto cargada — clic para cambiar</span>';
        }
    }
);
btnUploadPhoto.addEventListener('click', () => mainWidget.open());
btnClearImg.addEventListener('click', () => {
    fImageUrl.value = ''; imgPreview.src = ''; imgPreviewField.style.display = 'none';
    btnUploadPhoto.innerHTML = '<span style="font-size:22px;">📷</span><span>Clic para subir la foto principal</span>';
});

// ════════════════════════════════════════════════════════════════
//  CLOUDINARY — Galería adicional (múltiple)
// ════════════════════════════════════════════════════════════════
const galleryWidget = window.cloudinary.createUploadWidget(
    { ...CLOUDINARY_CONFIG, sources: ['local'], multiple: true, maxFiles: 15 },
    (error, result) => {
        if (error) { showToast('Error al subir imágenes de galería.', 'error'); return; }
        if (result && result.event === 'success') {
            const url = result.info.secure_url;
            if (galleryImages.length < 15 && !galleryImages.includes(url)) {
                galleryImages.push(url);
                renderGalleryPreview();
            }
        }
    }
);
btnAddGallery.addEventListener('click', () => galleryWidget.open());

function renderGalleryPreview() {
    if (galleryImages.length === 0) {
        galleryPreview.innerHTML = `<p class="gallery-empty-hint">Sin fotos adicionales — agrega hasta 4</p>`;
        return;
    }
    galleryPreview.innerHTML = galleryImages.map((url, i) => `
        <div class="gallery-thumb-admin">
            <img src="${url}" alt="Foto ${i + 1}">
            <button type="button" class="gallery-thumb-remove" onclick="window.__removeGalleryImg(${i})">✕</button>
        </div>
    `).join('');
}
window.__removeGalleryImg = (index) => { galleryImages.splice(index, 1); renderGalleryPreview(); };

// ════════════════════════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════════════════════════
const formatPrice = (price) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(price);

function conditionClass(condition) {
    if (!condition) return '';
    const c = condition.toLowerCase();
    if (c.includes('nuevo sellado')) return 'new';
    if (c.includes('open box'))     return 'open-box';
    return '';
}

// ════════════════════════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════════════════════════
onAuthStateChanged(auth, (user) => { if (user) showDashboard(); else showLogin(); });

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email    = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;
    loginError.classList.remove('show');
    btnLogin.disabled = true; btnLogin.textContent = 'Iniciando sesión...';
    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
        const msgs = {
            'auth/invalid-credential': 'Correo o contraseña incorrectos.',
            'auth/user-not-found':     'No existe una cuenta con este correo.',
            'auth/wrong-password':     'Contraseña incorrecta.',
            'auth/too-many-requests':  'Demasiados intentos. Intenta más tarde.',
            'auth/invalid-email':      'El correo no tiene un formato válido.',
        };
        loginError.textContent = msgs[err.code] || `Error: ${err.message}`;
        loginError.classList.add('show');
    } finally {
        btnLogin.disabled = false; btnLogin.textContent = 'Iniciar sesión';
    }
});
btnLogout.addEventListener('click', async () => { if (unsubscribe) unsubscribe(); await signOut(auth); });
function showLogin()     { dashboardScreen.style.display = 'none'; loginScreen.style.display = 'flex'; loginForm.reset(); }
function showDashboard() { loginScreen.style.display = 'none'; dashboardScreen.style.display = 'block'; loadProducts(); }

// ════════════════════════════════════════════════════════════════
//  FIRESTORE — realtime
// ════════════════════════════════════════════════════════════════
function loadProducts() {
    tableLoading.style.display = 'block'; productsTable.style.display = 'none'; emptyState.style.display = 'none';
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    unsubscribe = onSnapshot(q, (snapshot) => {
        products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderTable(); updateStats();
        migrateBanner.style.display = products.length === 0 ? 'flex' : 'none';
    }, (err) => { console.error(err); showToast('Error al cargar productos.', 'error'); });
}

function renderTable() {
    tableLoading.style.display = 'none';
    if (products.length === 0) { productsTable.style.display = 'none'; emptyState.style.display = 'block'; return; }
    emptyState.style.display = 'none'; productsTable.style.display = 'table';
    productsTbody.innerHTML = products.map(p => {
        const img = (p.images && p.images[0]) ? p.images[0] : p.image;
        return `
        <tr>
            <td>
                <img class="product-row-img" src="${img || ''}" alt="${p.model}"
                     onerror="this.src='https://placehold.co/52x52/1c1c26/52525b?text=📷'">
            </td>
            <td>
                <div class="product-row-name">${p.model} ${p.featured ? '<span style="background:#2997ff22;color:#2997ff;font-size:10px;padding:2px 6px;border-radius:4px;font-weight:600;">⭐ DESTACADO</span>' : ''}</div>
                <div>
                    <span class="product-row-category">${p.category}</span>
                    ${p.storage ? `<span class="product-row-category">${p.storage}</span>` : ''}
                    ${(p.images && p.images.length > 1) ? `<span class="product-row-category">${p.images.length} fotos</span>` : ''}
                </div>
            </td>
            <td class="price-cell">${formatPrice(p.price)}</td>
            <td><span class="condition-badge ${conditionClass(p.condition)}">${p.condition || '—'}</span></td>
            <td>${p.batteryHealth || '—'}</td>
            <td>
                <div class="action-btns">
                    <button class="btn-edit"   onclick="window.__adminEdit('${p.id}')">Editar</button>
                    <button class="btn-delete" onclick="window.__adminDelete('${p.id}', '${p.model.replace(/'/g, "\\'")}')">Eliminar</button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

function updateStats() {
    statTotal.textContent = products.length;
    const cats = new Set(products.map(p => p.category ? p.category.trim() : '').filter(Boolean));
    statCategories.textContent = cats.size;
    if (products.length > 0) {
        const prices = products.map(p => p.price).filter(Boolean);
        statMaxPrice.textContent = formatPrice(Math.max(...prices));
        statMinPrice.textContent = formatPrice(Math.min(...prices));
        const totalValue = prices.reduce((acc, curr) => acc + curr, 0);
        statInventoryValue.textContent = formatPrice(totalValue);
    } else {
        statMaxPrice.textContent = '—'; statMinPrice.textContent = '—'; statInventoryValue.textContent = '—';
    }
}

// ════════════════════════════════════════════════════════════════
//  MODAL — Abrir / Cerrar
// ════════════════════════════════════════════════════════════════
function openModal(product = null) {
    document.getElementById('product-form').reset();
    imgPreviewField.style.display = 'none'; imgPreview.src = ''; fImageUrl.value = ''; editingId = null;
    galleryImages = []; renderGalleryPreview();
    btnUploadPhoto.innerHTML = '<span style="font-size:22px;">📷</span><span>Clic para subir la foto principal</span>';

    if (product) {
        editingId = product.id;
        modalTitle.textContent = 'Editar Producto'; btnSaveText.textContent = 'Guardar cambios';
        fId.value = product.id; fModel.value = product.model || ''; fCategory.value = product.category || '';
        fPrice.value = product.price || ''; fStorage.value = product.storage || '';
        fCondition.value = product.condition || ''; fBattery.value = product.batteryHealth || '';
        fSubtitle.value = product.subtitle || ''; fDescription.value = product.description || '';
        fFeatured.checked = product.featured || false;
        // Main image
        const mainImg = product.image || (product.images && product.images[0]) || '';
        fImageUrl.value = mainImg;
        if (mainImg) {
            imgPreview.src = mainImg; imgPreviewField.style.display = 'block';
            btnUploadPhoto.innerHTML = '<span style="font-size:22px;">✅</span><span>Foto cargada — clic para cambiar</span>';
        }
        // Gallery images (additional, excluding main)
        galleryImages = (product.images || []).filter(url => url !== mainImg);
        renderGalleryPreview();
    } else {
        modalTitle.textContent = 'Agregar Producto'; btnSaveText.textContent = 'Guardar producto';
        fId.value = ''; fFeatured.checked = false;
    }
    modalOverlay.classList.add('open'); fModel.focus();
}

function closeModal() { modalOverlay.classList.remove('open'); editingId = null; }
modalClose.addEventListener('click', closeModal);
btnCancel.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ════════════════════════════════════════════════════════════════
//  SAVE PRODUCT
// ════════════════════════════════════════════════════════════════
btnSave.addEventListener('click', () => saveProduct());

async function saveProduct() {
    if (!fModel.value.trim())       { showToast('El modelo es obligatorio.', 'error');       fModel.focus();       return; }
    if (!fCategory.value)           { showToast('Selecciona una categoría.', 'error');        fCategory.focus();    return; }
    if (!fPrice.value || Number(fPrice.value) <= 0) { showToast('Ingresa un precio válido.', 'error'); fPrice.focus(); return; }
    if (!fCondition.value)          { showToast('Selecciona el estado del equipo.', 'error'); fCondition.focus();   return; }
    if (!fDescription.value.trim()) { showToast('La descripción es obligatoria.', 'error');   fDescription.focus(); return; }

    btnSave.disabled = true; btnSaveText.textContent = 'Guardando...';

    try {
        const mainImg  = fImageUrl.value.trim();
        const allImages = mainImg ? [mainImg, ...galleryImages] : [...galleryImages];

        const data = {
            model:         fModel.value.trim(),
            category:      fCategory.value.trim(),
            price:         Number(fPrice.value),
            storage:       fStorage.value      || null,
            condition:     fCondition.value,
            batteryHealth: fBattery.value.trim()     || null,
            subtitle:      fSubtitle.value.trim()    || '',
            description:   fDescription.value.trim(),
            image:         mainImg,
            images:        allImages,
            featured:      fFeatured.checked,
            updatedAt:     serverTimestamp()
        };

        if (editingId) {
            await setDoc(doc(db, 'products', editingId), {
                ...data,
                createdAt: products.find(p => p.id === editingId)?.createdAt || serverTimestamp()
            });
            showToast(`"${data.model}" actualizado.`, 'success');
        } else {
            data.createdAt = serverTimestamp();
            await addDoc(collection(db, 'products'), data);
            showToast(`"${data.model}" agregado. 🎉`, 'success');
        }
        closeModal();
    } catch (err) {
        console.error(err); showToast('Error al guardar.', 'error');
    } finally {
        btnSave.disabled = false;
        btnSaveText.textContent = editingId ? 'Guardar cambios' : 'Guardar producto';
    }
}

// ════════════════════════════════════════════════════════════════
//  EDIT & DELETE
// ════════════════════════════════════════════════════════════════
window.__adminEdit   = (id) => { const p = products.find(p => p.id === id); if (p) openModal(p); };
window.__adminDelete = async (id, name) => {
    const confirmed = await showConfirm(name);
    if (!confirmed) return;
    try { await deleteDoc(doc(db, 'products', id)); showToast(`"${name}" eliminado.`, 'success'); }
    catch (err) { console.error(err); showToast('Error al eliminar.', 'error'); }
};

btnAddProduct.addEventListener('click', () => openModal());

// ════════════════════════════════════════════════════════════════
//  MIGRATE
// ════════════════════════════════════════════════════════════════
btnMigrate.addEventListener('click', async () => {
    btnMigrate.textContent = 'Subiendo...'; btnMigrate.disabled = true;
    try {
        for (const p of SAMPLE_PRODUCTS) {
            await addDoc(collection(db, 'products'), { ...p, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        }
        migrateBanner.style.display = 'none';
        showToast('¡Productos iniciales migrados!', 'success');
    } catch (err) {
        console.error(err); showToast('Error al migrar.', 'error');
        btnMigrate.textContent = 'Reintentar'; btnMigrate.disabled = false;
    }
});
