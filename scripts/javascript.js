// MK FINDS - FIXED - Firebase Auth Admin
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, addDoc, deleteDoc, doc, updateDoc, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBIbEvUMldBGYoTU_Phvaq6NWN0PdkGIpM",
  authDomain: "mk-finds-f83df.firebaseapp.com",
  projectId: "mk-finds-f83df",
  storageBucket: "mk-finds-f83df.firebasestorage.app",
  messagingSenderId: "898629484453",
  appId: "1:898629484453:web:8d201b0d384ab28c37324c"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const WHATSAPP = "27688289347";

let products = [];
let cart = {};
let orders = [];
let currentFilter = 'all';
let tempImgs = ["","","","",""];
const grid = document.getElementById("productGrid");

onSnapshot(collection(db, "products"), (snap) => {
  products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  render(); renderAdminP();
}, (err) => { console.log("Firestore products error:", err.message); });

onSnapshot(query(collection(db, "orders"), orderBy("createdAt","desc")), (snap) => {
  orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderAdminO();
}, (err) => { console.log("Firestore orders error (normal for customers):", err.message); });

function render(){
  if(!grid) return;
  grid.innerHTML = "";
  const list = products.filter(p => currentFilter === 'all' || p.cat === currentFilter);
  document.getElementById("noResult").hidden = list.length !== 0;
  list.forEach(p => {
    const el = document.createElement("article");
    el.className = "product";
    el.innerHTML = `<div class="p-img"><img src="${p.img}" alt="${p.name}" loading="lazy"></div><p class="p-cat">${p.label}</p><h3>${p.name}</h3><p class="p-price">R${p.price}</p><button class="add-btn" data-id="${p.id}">Add to Cart</button>`;
    grid.appendChild(el);
  });
}
document.querySelectorAll(".filter").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter; render();
  });
});
if(grid){
  grid.addEventListener("click", e => {
    if(!e.target.classList.contains("add-btn")) return;
    const id = e.target.dataset.id;
    cart[id] = (cart[id] || 0) + 1;
    renderCart();
    e.target.textContent = "Added ✓";
    setTimeout(() => e.target.textContent = "Add to Cart", 800);
  });
}
const drawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("cartOverlay");
function getTotal(){ return Object.entries(cart).reduce((sum,[id,qty]) => { const p = products.find(x => x.id == id); return sum + (p ? p.price * qty : 0); }, 0); }
function getCount(){ return Object.values(cart).reduce((a,b) => a+b, 0); }
function renderCart(){
  document.getElementById("cartCount").textContent = getCount();
  document.getElementById("cartTotal").textContent = "R" + getTotal();
  const box = document.getElementById("cartItems");
  if(getCount() === 0){ box.innerHTML = `<p class="cart-empty">Nothing in here yet.</p>`; return; }
  box.innerHTML = Object.entries(cart).map(([id,qty]) => {
    const p = products.find(x => x.id == id); if(!p) return "";
    return `<div class="cart-item"><img src="${p.img}"><div class="cart-info"><b>${p.name}</b><span>R${p.price}</span></div><div class="cart-qty"><button class="qty-btn" onclick="changeQty('${p.id}',-1)">−</button><span class="qty-num">${qty}</span><button class="qty-btn" onclick="changeQty('${p.id}',1)">+</button></div></div>`;
  }).join("");
}
window.changeQty = (id,d) => { cart[id] = (cart[id]||0)+d; if(cart[id]<=0) delete cart[id]; renderCart(); };
document.getElementById("openCart").onclick = () => { drawer.classList.add("open"); overlay.classList.add("show"); };
window.closeCart = () => { drawer.classList.remove("open"); overlay.classList.remove("show"); };
document.getElementById("closeCart").onclick = window.closeCart;
overlay.onclick = window.closeCart;
document.getElementById("emptyCart").onclick = () => { cart = {}; renderCart(); };
window.toggleAddress = () => {
  const method = document.getElementById("deliveryMethod").value;
  const addr = document.getElementById("custAddress");
  const note = document.getElementById("deliveryNote");
  if(method==="Courier"){ addr.style.display="block"; note.innerText="Courier: Please enter your full delivery address below."; }
  else { addr.style.display="none"; addr.value=""; note.innerText="Pickup: We will WhatsApp you pickup details."; }
};
document.getElementById("checkoutBtn").onclick = () => { if(getCount()===0) return alert("Cart is empty"); window.closeCart(); document.getElementById("checkoutModal").classList.add("show"); window.toggleAddress(); };
window.closeCheckout = () => document.getElementById("checkoutModal").classList.remove("show");
window.placeOrder = async () => {
  const name = document.getElementById("custName").value.trim();
  const phone = document.getElementById("custPhone").value.trim();
  const method = document.getElementById("deliveryMethod").value;
  const addr = document.getElementById("custAddress").value.trim();
  if(!name || !phone || getCount()===0) return alert("Please fill name + phone");
  if(method==="Courier" && !addr) return alert("Please enter address for Courier");
  const total = getTotal();
  const items = Object.entries(cart).map(([id,qty]) => { const p = products.find(x=>x.id==id); return `${p.name} x${qty}`; }).join(", ");
  const code = "MK" + Math.floor(1000+Math.random()*9000);
  const order = { code, customer:name, phone, address: method==="Courier"?addr:"Pickup", delivery:method, items, total, status:"Confirmed", date:new Date().toLocaleString(), createdAt: Date.now() };
  try { await addDoc(collection(db,"orders"), order); } catch(e){ alert("Order saved locally, Firebase error: "+e.message); }
  const msg = `NEW ORDER - MK Finds%0A%0AOrder Code: ${code}%0AName: ${name}%0APhone: ${phone}%0ADelivery: ${method}%0AAddress: ${order.address}%0A%0AItems: ${items}%0A%0ATotal: R${total}`;
  window.open(`https://wa.me/${WHATSAPP}?text=${msg}`,'_blank');
  cart = {}; renderCart(); alert("MK Code: "+code);
};
window.trackOrder = () => {
  const phone = document.getElementById("trackPhone").value.trim();
  const code = document.getElementById("trackCode").value.trim().toUpperCase();
  let found = orders;
  if(code) found = found.filter(o => (o.code||"").toUpperCase()===code);
  else if(phone) found = found.filter(o => o.phone===phone);
  else { document.getElementById("trackResult").innerText="Enter phone or MK Code"; return; }
  document.getElementById("trackResult").innerText = found.length ? found.map(o=>`Order ${o.code}: ${o.status} - ${o.delivery} - R${o.total} - ${o.items}`).join(" | ") : "No order found.";
};

// --- ADMIN AUTH ---
document.getElementById("openAdminBtn").onclick = () => {
  const m = document.getElementById("adminModal"); m.classList.add("show");
  if(auth.currentUser){
    document.getElementById("loginForm").style.display="none";
    document.getElementById("adminDash").style.display="block"; renderAdmin();
  } else {
    document.getElementById("loginForm").style.display="block";
    document.getElementById("adminDash").style.display="none";
  }
};
window.closeAdmin = () => document.getElementById("adminModal").classList.remove("show");

window.adminLogin = async () => {
  const email = document.getElementById("adminUser").value.trim();
  const pass = document.getElementById("adminPass").value;
  if(!email || !pass) return document.getElementById("loginMsg").innerText="Enter email + password";
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    document.getElementById("loginMsg").innerText="";
    document.getElementById("loginForm").style.display="none";
    document.getElementById("adminDash").style.display="block"; renderAdmin();
  } catch(e){
    document.getElementById("loginMsg").innerText = "Login failed: " + e.message;
  }
};

window.logoutAdmin = async () => {
  await signOut(auth);
  document.getElementById("loginForm").style.display="block";
  document.getElementById("adminDash").style.display="none";
};

onAuthStateChanged(auth, (user) => {
  if(user){
    const dash = document.getElementById("adminDash");
    if(dash && document.getElementById("adminModal").classList.contains("show")){
      document.getElementById("loginForm").style.display="none";
      dash.style.display="block"; renderAdmin();
    }
  }
});

window.switchTab = (t, el) => {
  document.querySelectorAll('.admin-card').forEach(c=>c.classList.add('hidden'));
  document.getElementById('tab-'+t).classList.remove('hidden');
  document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
  if(el) el.classList.add('active');
  if(t==='products') renderAdminP();
  if(t==='orders') renderAdminO();
};
window.handleImg = (input, idx) => {
  const file = input.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas'); const maxW=800; let w=img.width,h=img.height;
      if(w>maxW){ h=h*(maxW/w); w=maxW; }
      canvas.width=w; canvas.height=h; canvas.getContext('2d').drawImage(img,0,0,w,h);
      tempImgs[idx]=canvas.toDataURL('image/jpeg',0.7);
      const prev=document.getElementById('prev'+idx); if(prev){ prev.src=tempImgs[idx]; prev.style.display='block'; }
      const up=document.getElementById('up'+idx); if(up) up.parentElement.classList.add('has');
    }; img.src=e.target.result;
  }; reader.readAsDataURL(file);
};
window.addProduct = async () => {
  const name = document.getElementById("newName").value.trim();
  const price = parseInt(document.getElementById("newPrice").value);
  const cat = document.getElementById("newCat").value;
  const linkImg = document.getElementById("newImg").value.trim();
  if(!name || !price) return alert("Enter Name and Price");
  let imgs = tempImgs.filter(x=>x);
  if(linkImg) imgs.unshift(linkImg);
  if(!imgs.length) imgs=["https://placehold.co/400x500/1A3A5A/FFFFFF?text=MK+Finds"];
  let label = cat==="perfume"?"Perfume":cat==="beauty"?"Beauty":"Accessories";
  try {
    await addDoc(collection(db,"products"), { name, cat, label, price, img:imgs[0], images:imgs, createdAt:Date.now() });
  } catch(e){ return alert("Firebase error: "+e.message+" — Check Firestore Rules / Are you logged in?"); }
  document.getElementById("newName").value=""; document.getElementById("newPrice").value=""; document.getElementById("newImg").value="";
  tempImgs=["","","","",""];
  document.querySelectorAll('.prev').forEach(i=>{i.style.display='none';i.src=''});
  document.querySelectorAll('.upload-box').forEach(b=>b.classList.remove('has'));
  alert("Product added! ✅ "+name);
};
window.renderAdmin = () => { renderAdminP(); renderAdminO(); };
window.renderAdminP = () => {
  const box = document.getElementById("adminProducts"); if(!box) return;
  box.innerHTML = products.length ? "" : "<p>No products yet</p>";
  products.forEach(p => {
    box.innerHTML += `<div class="admin-item"><img src="${p.img}"><span style="flex:1;text-align:left"><b>${p.name}</b> (${p.label})<br><small>R${p.price}</small></span><button onclick="deleteProduct('${p.id}')">🗑️</button></div>`;
  });
};
window.renderAdminO = () => {
  const tbody = document.getElementById("adminOrders"); if(!tbody) return;
  tbody.innerHTML = orders.length ? "" : "<tr><td colspan='10'>No orders yet</td></tr>";
  orders.forEach(o => {
    tbody.innerHTML += `<tr><td><b>${o.code}</b></td><td>${o.customer}</td><td>${o.phone}</td><td>${o.address}</td><td>${o.items}</td><td>R${o.total}</td><td><select onchange="changeStatus('${o.id}',this.value)"><option ${o.status==='Confirmed'?'selected':''}>Confirmed</option><option ${o.status==='Packed'?'selected':''}>Packed</option><option ${o.status==='On its way'?'selected':''}>On its way</option><option ${o.status==='Delivered'?'selected':''}>Delivered</option></select></td><td>${o.delivery}</td><td>${o.date||''}</td><td><button onclick="deleteOrder('${o.id}')">✕</button></td></tr>`;
  });
};
window.deleteProduct = async (id) => { try{ await deleteDoc(doc(db,"products",id)); }catch(e){ alert(e.message); } };
window.changeStatus = async (id,status) => { try{ await updateDoc(doc(db,"orders",id), {status}); }catch(e){ alert(e.message); } };
window.deleteOrder = async (id) => { try{ await deleteDoc(doc(db,"orders",id)); }catch(e){ alert(e.message); } };
window.showCard = (which) => {
  const aboutCard=document.getElementById("about"), contactCard=document.getElementById("contact");
  const aboutBtn=document.getElementById("aboutBtn"), contactBtn=document.getElementById("contactBtn");
  if(which==="about"){
    const isOpen=aboutCard.classList.contains("show");
    aboutCard.classList.remove("show"); aboutCard.style.display="none"; contactCard.classList.remove("show"); contactCard.style.display="none";
    if(aboutBtn) aboutBtn.classList.remove("active"); if(contactBtn) contactBtn.classList.remove("active");
    if(!isOpen){ aboutCard.style.display="block"; aboutCard.classList.add("show"); if(aboutBtn) aboutBtn.classList.add("active"); }
  } else {
    const isOpen=contactCard.classList.contains("show");
    aboutCard.classList.remove("show"); aboutCard.style.display="none"; contactCard.classList.remove("show"); contactCard.style.display="none";
    if(aboutBtn) aboutBtn.classList.remove("active"); if(contactBtn) contactBtn.classList.remove("active");
    if(!isOpen){ contactCard.style.display="block"; contactCard.classList.add("show"); if(contactBtn) contactBtn.classList.add("active"); }
  }
};
window.hideCard = (which) => { const c=document.getElementById(which); if(c){ c.classList.remove("show"); c.style.display="none"; } };
window.setFilter = (f) => { currentFilter=f; document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active", b.dataset.filter===f)); render(); };
render(); renderCart();
