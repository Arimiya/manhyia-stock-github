const API = '/api';

async function checkMe() {
  const r = await fetch(API + '/me');
  const j = await r.json();
  const userBar = document.getElementById('userBar');
  if (j.id) {
    userBar.innerHTML = `Logged in as <strong>${j.username}</strong> (<em>${j.role}</em>) <button id="btnLogout">Logout</button>`;
    document.getElementById('btnAdd').style.display = 'inline-block';
    document.getElementById('btnLogout').addEventListener('click', async () => {
      await fetch(API + '/logout', { method: 'POST' });
      location.reload();
    });
  } else {
    userBar.innerHTML = `<a href="/login.html">Login</a>`;
  }
}

async function fetchItems(q='') {
  const url = new URL(API + '/items', location.origin);
  if (q) url.searchParams.set('q', q);
  const r = await fetch(url);
  return r.json();
}

function render(items) {
  const tbody = document.querySelector('#itemsTable tbody');
  tbody.innerHTML = '';
  let low = [];
  items.forEach(it => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${it.name}</td><td>${it.category||''}</td><td>${it.quantity}</td><td>${it.reorder_level}</td>
      <td>
        <button class="use" data-id="${it.id}" data-name="${it.name}">Use</button>
        <button class="receive" data-id="${it.id}" data-name="${it.name}">Receive</button>
      </td>`;
    tbody.appendChild(tr);
    if (it.quantity <= (it.reorder_level || 0)) low.push(it);
  });
  const lowEl = document.getElementById('lowStock');
  lowEl.textContent = low.length ? `Low stock: ${low.map(i=>i.name).join(', ')}` : '';
  // attach handlers
  document.querySelectorAll('button.use').forEach(b => b.addEventListener('click', onUse));
  document.querySelectorAll('button.receive').forEach(b => b.addEventListener('click', onReceive));
}

async function load(q='') {
  const items = await fetchItems(q);
  render(items);
}

document.getElementById('btnSearch').addEventListener('click', ()=> load(document.getElementById('q').value));
document.getElementById('btnRefresh').addEventListener('click', ()=> load());
document.getElementById('btnAdd').addEventListener('click', () => openAddModal());

window.onUse = async (e) => {
  const id = e.currentTarget.dataset.id;
  const name = e.currentTarget.dataset.name;
  const qty = parseInt(prompt(`Quantity to use from "${name}"`, '1'));
  if (!qty) return;
  await fetch('/api/transactions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item_id: id, type: 'out', quantity: qty, note: 'Used in ward' })
  });
  load();
};

window.onReceive = async (e) => {
  const id = e.currentTarget.dataset.id;
  const name = e.currentTarget.dataset.name;
  const qty = parseInt(prompt(`Quantity received for "${name}"`, '10'));
  if (!qty) return;
  await fetch('/api/transactions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item_id: id, type: 'in', quantity: qty, note: 'Restock' })
  });
  load();
};

function openAddModal() {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');
  document.getElementById('modalTitle').textContent = 'Add Item';
  body.innerHTML = `
    <label>Name<br/><input id="mi_name" /></label><br/>
    <label>Category<br/><input id="mi_category" /></label><br/>
    <label>Unit<br/><input id="mi_unit" /></label><br/>
    <label>Quantity<br/><input id="mi_quantity" type="number" value="0" /></label><br/>
    <label>Reorder Level<br/><input id="mi_reorder" type="number" value="0" /></label><br/>
    <label>Supplier<br/><input id="mi_supplier" /></label><br/>
    <label>Expiry (YYYY-MM-DD)<br/><input id="mi_expiry" /></label><br/>
    <label>Location<br/><input id="mi_location" /></label><br/>
    <button id="modalSave">Save</button>
  `;
  modal.style.display = 'flex';
  document.getElementById('modalCancel').onclick = () => modal.style.display = 'none';
  document.getElementById('modalSave').onclick = async () => {
    const payload = {
      name: document.getElementById('mi_name').value,
      category: document.getElementById('mi_category').value,
      unit: document.getElementById('mi_unit').value,
      quantity: parseInt(document.getElementById('mi_quantity').value) || 0,
      reorder_level: parseInt(document.getElementById('mi_reorder').value) || 0,
      supplier: document.getElementById('mi_supplier').value,
      expiry_date: document.getElementById('mi_expiry').value || null,
      location: document.getElementById('mi_location').value
    };
    await fetch('/api/items', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
    document.getElementById('modal').style.display = 'none';
    load();
  };
}

checkMe();
load();
