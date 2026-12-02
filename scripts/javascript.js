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
    e.target.textContent =
