const apiBase = '/api/items';

function $qs(sel, root = document) { return root.querySelector(sel); }
function $qa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

const tableBody = $qs('#items-table tbody');
const alertArea = $qs('#alert-area');
const itemModalEl = document.getElementById('itemModal');
const bsModal = new bootstrap.Modal(itemModalEl);

function getToken() { return localStorage.getItem('token'); }
function getUser() { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; }
function setUser(user, token) { if (token) localStorage.setItem('token', token); if (user) localStorage.setItem('user', JSON.stringify(user)); }
function logoutUser() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    updateNavbar();
    // redirect to login page after logout
    try { window.location.href = '/login.html'; } catch (e) { /* ignore in non-browser env */ }
}

function authHeaders() {
    const token = getToken();
    return token ? { 'Authorization': 'Bearer ' + token } : {};
}

function updateNavbar() {
    const user = getUser();
    const info = $qs('#userInfo');
    const btnLogin = $qs('#btn-login');
    const btnLogout = $qs('#btn-logout');
    const btnNew = $qs('#btn-new');
    if (user) {
        info.textContent = `${user.name} (${user.role})`;
        btnLogin.style.display = 'none';
        btnLogout.style.display = 'inline-block';
        // show add button only for admin
        btnNew.style.display = user.role === 'admin' ? 'inline-block' : 'none';
    } else {
        info.textContent = '';
        btnLogin.style.display = 'inline-block';
        btnLogout.style.display = 'none';
        btnNew.style.display = 'none';
    }
}

// wire logout
document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'btn-logout') {
        logoutUser();
    }
});

async function fetchItems() {
    const res = await fetch(apiBase);
    if (!res.ok) throw new Error('Gagal mengambil data');
    return await res.json();
}

function showAlert(msg, type = 'success') {
    alertArea.innerHTML = `<div class="alert alert-${type} alert-dismissible" role="alert">${msg}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
}

function formatRupiah(value) {
    try {
        const num = Number(value) || 0;
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(num);
    } catch (e) {
        return value;
    }
}

function formatNumberForInput(value) {
    try {
        const num = Number(value) || 0;
        return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
    } catch (e) {
        return value;
    }
}

function parseLocalizedNumber(s) {
    if (typeof s === 'number') return s;
    if (!s) return 0;
    let str = String(s).trim();
    // remove currency symbols and spaces
    str = str.replace(/[^0-9.,\-]/g, '');
    const hasDot = str.indexOf('.') !== -1;
    const hasComma = str.indexOf(',') !== -1;
    if (hasDot && hasComma) {
        // if last comma after last dot -> assume Indonesian format: '.' thousands, ',' decimal
        if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
            str = str.replace(/\./g, '').replace(/,/g, '.');
        } else {
            // assume US format like 1,234.56 -> remove commas
            str = str.replace(/,/g, '');
        }
    } else if (hasComma && !hasDot) {
        // only comma present -> decimal separator
        str = str.replace(/\./g, '').replace(/,/g, '.');
    } else {
        // only dot or none -> remove commas just in case
        str = str.replace(/,/g, '');
    }
    const n = parseFloat(str);
    return Number.isNaN(n) ? 0 : n;
}

function renderTable(items) {
    // Render header and rows based on user role (admin sees Created and Aksi)
    const user = getUser();
    const isAdmin = user && user.role === 'admin';
    const thead = $qs('#table-head');
    if (isAdmin) {
        thead.innerHTML = `<tr>
            <th>ID</th>
            <th>Nama</th>
            <th>Gambar</th>
            <th>Deskripsi</th>
            <th>Qty</th>
            <th>Harga</th>
            <th>Created</th>
            <th>Aksi</th>
        </tr>`;
    } else {
        // user / guest: no Created, no Aksi but show image
        thead.innerHTML = `<tr>
            <th>ID</th>
            <th>Nama</th>
            <th>Gambar</th>
            <th>Deskripsi</th>
            <th>Qty</th>
            <th>Harga</th>
        </tr>`;
    }

    tableBody.innerHTML = '';
    items.forEach(it => {
        const tr = document.createElement('tr');
        const imgHtml = it.image ? `<div class="thumb" data-src="/uploads/${it.image}"><img src="/uploads/${it.image}" alt="${escapeHtml(it.name)}"></div>` : '';
        if (isAdmin) {
            tr.innerHTML = `
            <td>${it.id}</td>
            <td>${escapeHtml(it.name)}</td>
            <td>${imgHtml}</td>
            <td>${escapeHtml(it.description)}</td>
            <td>${it.quantity}</td>
            <td class="price-col">${formatRupiah(it.price)}</td>
            <td>${it.created_at}</td>
            <td>
                <button data-id="${it.id}" class="btn btn-sm btn-primary btn-edit">Edit</button>
                <button data-id="${it.id}" class="btn btn-sm btn-danger btn-delete">Hapus</button>
            </td>
        `;
        } else {
            tr.innerHTML = `
            <td>${it.id}</td>
            <td>${escapeHtml(it.name)}</td>
            <td>${imgHtml}</td>
            <td>${escapeHtml(it.description)}</td>
            <td>${it.quantity}</td>
            <td class="price-col">${formatRupiah(it.price)}</td>
        `;
        }
        tableBody.appendChild(tr);
    });

    // attach click handler for thumbnails to open image modal
    const imageModalEl = document.getElementById('imageModal');
    const imageModalImg = document.getElementById('imageModalImg');
    const bsImageModal = new bootstrap.Modal(imageModalEl);
    tableBody.querySelectorAll('.thumb').forEach(el => {
        el.addEventListener('click', (e) => {
            const src = el.getAttribute('data-src');
            if (src && imageModalImg) {
                imageModalImg.src = src;
                bsImageModal.show();
            }
        });
    });
}

function escapeHtml(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

async function refresh() {
    try {
        const items = await fetchItems();
        renderTable(items);
        updateNavbar();
    } catch (err) {
        showAlert(err.message, 'danger');
    }
}

// New button
$qs('#btn-new').addEventListener('click', () => {
    $qs('#modalTitle').textContent = 'Tambah Item';
    $qs('#itemForm').reset();
    $qs('#itemId').value = '';
    // default price to localized 0,00
    $qs('#price').value = formatNumberForInput(0);
    // reset image input & preview
    const img = $qs('#image');
    const imgGroup = $qs('#imageGroup');
    const p = $qs('#imagePreview');
    if (img) { img.value = ''; if (p) { p.style.display = 'none'; p.src = ''; } }
    // show/hide image input depending on role
    if (imgGroup) { const u = getUser(); imgGroup.style.display = (u && u.role === 'admin') ? 'block' : 'none'; }
    bsModal.show();
});

// Save button
$qs('#saveBtn').addEventListener('click', async () => {
    const id = $qs('#itemId').value;
    const name = $qs('#name').value.trim();
    if (!name) { showAlert('Nama wajib diisi', 'warning'); return; }

    const bodyData = {
        name,
        description: $qs('#description').value.trim(),
        quantity: parseInt($qs('#quantity').value, 10) || 0,
        price: parseLocalizedNumber($qs('#price').value)
    };

    // detect file
    const fileInput = $qs('#image');
    const hasFile = fileInput && fileInput.files && fileInput.files.length > 0;

    try {
        let res;

        if (hasFile) {
            // Upload-first flow: upload image to /api/items/upload using multipart (include token in query as fallback),
            // then send JSON (PUT/POST) referencing returned filename. This avoids sending PUT+multipart.
            const token = getToken();
            const qs = token ? `?token=${encodeURIComponent(token)}` : '';
            const fdUpload = new FormData();
            fdUpload.append('image', fileInput.files[0]);
            const upRes = await fetch(`${apiBase}/upload${qs}`, { method: 'POST', body: fdUpload });
            if (!upRes.ok) {
                const e = await upRes.json().catch(() => ({ error: 'Upload failed' }));
                throw new Error(e.error || 'Gagal mengunggah file');
            }
            const upJson = await upRes.json();
            bodyData.image = upJson.filename;
        }

        // send JSON update/create including image filename (if any)
        if (id) {
            res = await fetch(`${apiBase}/${id}`, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()), body: JSON.stringify(bodyData) });
        } else {
            res = await fetch(apiBase, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()), body: JSON.stringify(bodyData) });
        }

        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Unknown' }));
            throw new Error(err.error || 'Gagal menyimpan item');
        }
        showAlert(id ? 'Item diperbarui' : 'Item ditambahkan', 'success');
        bsModal.hide();
        await refresh();
    } catch (err) {
        showAlert(err.message, 'danger');
    }
});

// Table actions (edit/delete) using event delegation
tableBody.addEventListener('click', async (e) => {
    const edit = e.target.closest('.btn-edit');
    const del = e.target.closest('.btn-delete');
    if (edit) {
        const id = edit.dataset.id;
        // fetch item
        const res = await fetch(`${apiBase}/${id}`, { headers: authHeaders() });
        if (!res.ok) { showAlert('Gagal mengambil item', 'danger'); return; }
        const item = await res.json();
        $qs('#modalTitle').textContent = 'Edit Item';
        $qs('#itemId').value = item.id;
        $qs('#name').value = item.name;
        $qs('#description').value = item.description;
        $qs('#quantity').value = item.quantity;
        $qs('#price').value = formatNumberForInput(item.price);
        // image preview and show/hide input based on role
        const p = $qs('#imagePreview');
        const imgGroup = $qs('#imageGroup');
        if (p) {
            if (item.image) { p.src = '/uploads/' + item.image; p.style.display = 'block'; } else { p.style.display = 'none'; p.src = ''; }
        }
        if (imgGroup) { const u = getUser(); imgGroup.style.display = (u && u.role === 'admin') ? 'block' : 'none'; }
        bsModal.show();
    } else if (del) {
        const id = del.dataset.id;
        if (!confirm('Hapus item ini?')) return;
        const res = await fetch(`${apiBase}/${id}`, { method: 'DELETE', headers: authHeaders() });
        if (!res.ok) { showAlert('Gagal menghapus', 'danger'); return; }
        showAlert('Item dihapus', 'success');
        await refresh();
    }
});

// Initial load
updateNavbar();
refresh();

// image input preview handler
const imageInputEl = $qs('#image');
if (imageInputEl) {
    imageInputEl.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        const p = $qs('#imagePreview');
        if (f && p) {
            p.src = URL.createObjectURL(f);
            p.style.display = 'block';
        } else if (p) {
            p.src = '';
            p.style.display = 'none';
        }
    });
}
