const state = {
  token: null, user: null,
  vehicles: [], clients: [], sales: []
};
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

function setAuth(token, user){
  state.token = token; state.user = user;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  $('#userInfo').textContent = user ? `${user.name} (${user.role})` : '';
}

async function api(path, opts={}){
  const res = await fetch('/api'+path, {
    ...opts,
    headers: { 'Content-Type':'application/json', ...(state.token? { 'Authorization':'Bearer '+state.token }:{}) }
  });
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

function show(viewId){
  $$('#loginView, .view').forEach(v => v.classList.add('hidden'));
  if (viewId === 'loginView') $('#loginView').classList.remove('hidden');
  else {
    $('#'+viewId).classList.remove('hidden');
    $$('.tab').forEach(b=>b.classList.toggle('active', b.dataset.view===viewId));
  }
}

async function loadStats(){
  const s = await api('/stats');
  $('#statTotal').textContent = s.total;
  $('#statDisponibles').textContent = s.disponibles;
  $('#statVendidosMes').textContent = s.vendidos_mes;
}

function renderTable(el, rows, headers){
  el.innerHTML = '<tr>'+headers.map(h=>`<th>${h}</th>`).join('')+'</tr>'+
    rows.map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('');
}

async function loadVehicles(){
  state.vehicles = await api('/vehicles');
  const q = $('#searchVehicle').value?.toLowerCase() || '';
  const filtered = state.vehicles.filter(v => (v.brand+v.model).toLowerCase().includes(q));
  renderTable($('#tblVehicles'), filtered.map(v => [
    v.id, `${v.brand} ${v.model}`, v.year, '$'+Number(v.price).toLocaleString(), v.status,
    `<button data-id="${v.id}" class="editV">Editar</button>`
  ]), ['ID','Vehículo','Año','Precio','Estado','Acciones']);
  $$('#tblVehicles .editV').forEach(b=>b.onclick=()=>openVehicleModal(state.vehicles.find(v=>v.id==b.dataset.id)));
}

function openVehicleModal(v={ brand:'',model:'',year:new Date().getFullYear(),price:0,kilometers:0,color:'',status:'disponible',photos:[],description:'' }){
  $('#modalTitle').textContent = v.id ? 'Editar Vehículo' : 'Nuevo Vehículo';
  $('#modalBody').innerHTML = `
  <form id="vehicleForm">
    <div class="grid2">
      <label>Marca <input name="brand" value="${v.brand||''}" required></label>
      <label>Modelo <input name="model" value="${v.model||''}" required></label>
    </div>
    <div class="grid2">
      <label>Año <input name="year" type="number" value="${v.year||''}" required></label>
      <label>Precio <input name="price" type="number" step="0.01" value="${v.price||0}" required></label>
    </div>
    <div class="grid2">
      <label>Kilómetros <input name="kilometers" type="number" value="${v.kilometers||0}"></label>
      <label>Color <input name="color" value="${v.color||''}"></label>
    </div>
    <label>Estado
      <select name="status">
        <option ${v.status==='disponible'?'selected':''} value="disponible">disponible</option>
        <option ${v.status==='reservado'?'selected':''} value="reservado">reservado</option>
        <option ${v.status==='vendido'?'selected':''} value="vendido">vendido</option>
      </select>
    </label>
    <label>Descripción <textarea name="description">${v.description||''}</textarea></label>
    <button>Guardar</button>
  </form>`;
  openModal();
  $('#vehicleForm').onsubmit = async (e)=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    data.year = Number(data.year);
    data.price = Number(data.price);
    data.kilometers = Number(data.kilometers||0);
    if (v.id) await api('/vehicles/'+v.id, { method:'PUT', body: JSON.stringify(data)});
    else await api('/vehicles', { method:'POST', body: JSON.stringify(data)});
    closeModal();
    loadVehicles(); loadStats();
  };
}

async function loadClients(){
  state.clients = await api('/clients');
  const q = $('#searchClient').value?.toLowerCase() || '';
  const filtered = state.clients.filter(c => (c.name||'').toLowerCase().includes(q));
  renderTable($('#tblClients'), filtered.map(c => [
    c.id, c.name, c.dni||'', c.phone||'', c.email||'',
    `<button data-id="${c.id}" class="editC">Editar</button>`
  ]), ['ID','Nombre','DNI','Teléfono','Email','Acciones']);
  $$('#tblClients .editC').forEach(b=>b.onclick=()=>openClientModal(state.clients.find(c=>c.id==b.dataset.id)));
}

function openClientModal(c={ name:'',dni:'',phone:'',email:'',address:'',notes:'' }){
  $('#modalTitle').textContent = c.id ? 'Editar Cliente' : 'Nuevo Cliente';
  $('#modalBody').innerHTML = `
  <form id="clientForm">
    <label>Nombre <input name="name" value="${c.name||''}" required></label>
    <div class="grid2">
      <label>DNI <input name="dni" value="${c.dni||''}"></label>
      <label>Teléfono <input name="phone" value="${c.phone||''}"></label>
    </div>
    <div class="grid2">
      <label>Email <input name="email" value="${c.email||''}"></label>
      <label>Dirección <input name="address" value="${c.address||''}"></label>
    </div>
    <label>Notas <textarea name="notes">${c.notes||''}</textarea></label>
    <button>Guardar</button>
  </form>`;
  openModal();
  $('#clientForm').onsubmit = async (e)=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (c.id) await api('/clients/'+c.id, { method:'PUT', body: JSON.stringify(data)});
    else await api('/clients', { method:'POST', body: JSON.stringify(data)});
    closeModal(); loadClients();
  };
}

async function loadSales(){
  state.sales = await api('/sales');
  renderTable($('#tblSales'), state.sales.map(s => [
    s.id, s.date, s?.Vehicle ? (s.Vehicle.brand+' '+s.Vehicle.model) : s.vehicleId,
    s?.Client?.name || s.clientId, '$'+Number(s.price).toLocaleString(),
  ]), ['ID','Fecha','Vehículo','Cliente','Precio']);
}

function openSaleModal(){
  $('#modalTitle').textContent = 'Registrar Venta';
  const vehicleOptions = state.vehicles.filter(v=>v.status!=='vendido').map(v=>`<option value="${v.id}">${v.brand} ${v.model} (${v.year})</option>`).join('');
  const clientOptions = state.clients.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  $('#modalBody').innerHTML = `
  <form id="saleForm">
    <label>Fecha <input name="date" type="date" required value="${new Date().toISOString().slice(0,10)}"></label>
    <label>Vehículo <select name="vehicleId">${vehicleOptions}</select></label>
    <label>Cliente <select name="clientId">${clientOptions}</select></label>
    <label>Precio Final <input name="price" type="number" step="0.01" required></label>
    <button>Guardar</button>
  </form>`;
  openModal();
  $('#saleForm').onsubmit = async (e)=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    data.price = Number(data.price);
    data.sellerId = state.user.id;
    await api('/sales', { method:'POST', body: JSON.stringify(data)});
    closeModal(); loadSales(); loadVehicles(); loadStats();
  };
}

// Modal helpers
function openModal(){ $('#modal').classList.remove('hidden'); }
function closeModal(){ $('#modal').classList.add('hidden'); }
$('#modalClose').onclick = closeModal;

// Tabs
$$('.tab').forEach(b => b.onclick = ()=> {
  show(b.dataset.view);
  if (b.dataset.view==='dashboard') loadStats();
  if (b.dataset.view==='vehicles') loadVehicles();
  if (b.dataset.view==='clients') loadClients();
  if (b.dataset.view==='sales') loadSales();
});

// Login
$('#loginForm').onsubmit = async (e)=>{
  e.preventDefault();
  try{
    const data = Object.fromEntries(new FormData(e.target).entries());
    const res = await api('/auth/login', { method:'POST', body: JSON.stringify(data)});
    setAuth(res.token, res.user);
    $('#loginView').classList.add('hidden');
    show('dashboard'); loadStats();
  }catch(err){ alert(err.message); }
};

// Toolbar actions
$('#btnNewVehicle').onclick = ()=>openVehicleModal();
$('#searchVehicle').oninput = loadVehicles;
$('#btnNewClient').onclick = ()=>openClientModal();
$('#searchClient').oninput = loadClients;
$('#btnNewSale').onclick = ()=>openSaleModal();

// Restore session
(function init(){
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  if (token && user){
    setAuth(token, JSON.parse(user));
    show('dashboard'); loadStats();
  } else {
    show('loginView');
  }
})();
