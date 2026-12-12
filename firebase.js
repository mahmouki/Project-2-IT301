import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, onSnapshot, addDoc, setDoc, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, setPersistence, browserSessionPersistence, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBtJV6sSY3Dso9efJNLXHWcxxNAq7xDUGo",
  authDomain: "project2-cfde0.firebaseapp.com",
  projectId: "project2-cfde0",
  storageBucket: "project2-cfde0.firebasestorage.app",
  messagingSenderId: "375153152611",
  appId: "1:375153152611:web:e0051a4e41cf5e97761e56"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const gearRef = collection(db, "gear");
export const privateRef = collection(db, "gearPrivate");
export const persistenceReady = setPersistence(auth, browserSessionPersistence);

function clean(t) {
  if (t == null) return "";
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function badgeClass(s) {
  if (s == "Available") return "st-avail";
  if (s == "Checked Out") return "st-out";
  return "st-fix";
}

function sortGear(list) {
  list.sort(function (a, b) {
    return (a.name || "").localeCompare(b.name || "");
  });
}


export function initStudentPage() {
  var items = [];
  var body = document.getElementById("s-inventory-list");
  var searchBox = document.getElementById("s-search-input");
  var catBox = document.getElementById("s-filter-category");
  var statBox = document.getElementById("s-filter-status");

  function draw() {
    var total = 0, avail = 0, out = 0, repair = 0;
    for (var i = 0; i < items.length; i++) {
      total++;
      if (items[i].status == "Available") avail++;
      if (items[i].status == "Checked Out") out++;
      if (items[i].status == "Needs Repair" || items[i].status == "Out for Service") repair++;
    }
    document.getElementById("s-total-count").textContent = total;
    document.getElementById("s-available-count").textContent = avail;
    document.getElementById("s-checked-out-count").textContent = out;
    document.getElementById("s-repair-count").textContent = repair;

    var html = "";
    var search = searchBox.value.toLowerCase();
    for (var i = 0; i < items.length; i++) {
      var g = items[i];
      if (catBox.value != "All" && g.category != catBox.value) continue;
      if (statBox.value != "All" && g.status != statBox.value) continue;
      var text = (g.name + " " + g.serial).toLowerCase();
      if (text.indexOf(search) == -1) continue;

      html += "<tr><td>" + clean(g.name) + "</td><td>" + clean(g.serial) + "</td><td>" + clean(g.category) + "</td>";
      html += '<td><span class="badge ' + badgeClass(g.status) + '">' + clean(g.status) + "</span></td>";
      html += "<td>" + (clean(g.date) || "-") + "</td></tr>";
    }
    if (html == "") html = '<tr><td colspan="5">No gear found.</td></tr>';
    body.innerHTML = html;
  }

  searchBox.addEventListener("input", draw);
  catBox.addEventListener("change", draw);
  statBox.addEventListener("change", draw);

  onSnapshot(gearRef, function (snap) {
    items = [];
    snap.forEach(function (d) {
      var x = d.data();
      x.id = d.id;
      items.push(x);
    });
    sortGear(items);
    draw();
  }, function (err) {
    body.innerHTML = '<tr><td colspan="5">Could not load gear (' + err.code + ")</td></tr>";
  });
}


export function initManagerPage() {
  var items = [];
  var students = {};
  var loggingOut = false;
  var page = document.getElementById("manager-page");
  var msg = document.getElementById("msg");
  var form = document.getElementById("equipment-form");
  var body = document.getElementById("inventory-list");
  var searchBox = document.getElementById("search-input");
  var catBox = document.getElementById("filter-category");
  var statBox = document.getElementById("filter-status");

  function draw() {
    var total = 0, avail = 0, out = 0, repair = 0;
    for (var i = 0; i < items.length; i++) {
      items[i].student = students[items[i].id] || "";
      total++;
      if (items[i].status == "Available") avail++;
      if (items[i].status == "Checked Out") out++;
      if (items[i].status == "Needs Repair" || items[i].status == "Out for Service") repair++;
    }
    document.getElementById("total-count").textContent = total;
    document.getElementById("available-count").textContent = avail;
    document.getElementById("checked-out-count").textContent = out;
    document.getElementById("repair-count").textContent = repair;

    var html = "";
    var search = searchBox.value.toLowerCase();
    for (var i = 0; i < items.length; i++) {
      var g = items[i];
      if (catBox.value != "All" && g.category != catBox.value) continue;
      if (statBox.value != "All" && g.status != statBox.value) continue;
      var text = (g.name + " " + g.serial + " " + g.student).toLowerCase();
      if (text.indexOf(search) == -1) continue;

      html += "<tr><td>" + clean(g.name) + "</td><td>" + clean(g.serial) + "</td><td>" + clean(g.category) + "</td>";
      html += '<td><span class="badge ' + badgeClass(g.status) + '">' + clean(g.status) + "</span></td>";
      html += "<td>" + (clean(g.student) || "-") + "</td>";
      html += "<td>" + (clean(g.date) || "-") + "</td>";
      html += '<td><button type="button" class="edit-b" data-id="' + g.id + '">Edit</button> ';
      html += '<button type="button" class="del-b" data-id="' + g.id + '">Del</button></td></tr>';
    }
    if (html == "") html = '<tr><td colspan="7">No gear found.</td></tr>';
    body.innerHTML = html;
  }

  searchBox.addEventListener("input", draw);
  catBox.addEventListener("change", draw);
  statBox.addEventListener("change", draw);

  onAuthStateChanged(auth, function (user) {
    if (user) {
      page.hidden = false;
      onSnapshot(gearRef, function (snap) {
        items = [];
        snap.forEach(function (d) {
          var x = d.data();
          x.id = d.id;
          items.push(x);
        });
        sortGear(items);
        draw();
      }, function (err) {
        msg.textContent = "Load failed (" + err.code + ")";
      });
      onSnapshot(privateRef, function (snap) {
        students = {};
        snap.forEach(function (d) {
          students[d.id] = d.data().student;
        });
        draw();
      });
    } else {
      if (loggingOut) location.replace("index.html");
      else location.replace("login.html");
    }
  });

  document.getElementById("logout-btn").addEventListener("click", async function () {
    loggingOut = true;
    await signOut(auth);
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var gear = {
      name: document.getElementById("item-name").value.trim(),
      serial: document.getElementById("serial-number").value.trim(),
      category: document.getElementById("category").value,
      status: document.getElementById("status").value,
      date: document.getElementById("checkout-date").value
    };
    var studentName = document.getElementById("student-info").value.trim();
    var id = document.getElementById("record-id").value;

    if (gear.name == "" || gear.serial == "" || gear.category == "") {
      msg.textContent = "Item name, serial # and category are required";
      return;
    }

    try {
      if (id != "") {
        await setDoc(doc(db, "gear", id), gear);
        await setDoc(doc(db, "gearPrivate", id), { student: studentName });
        msg.textContent = "Updated " + gear.name;
      } else {
        var newDoc = await addDoc(gearRef, gear);
        await setDoc(doc(db, "gearPrivate", newDoc.id), { student: studentName });
        msg.textContent = "Added " + gear.name;
      }
      form.reset();
    } catch (err) {
      msg.textContent = "Save failed (" + err.code + ")";
    }
  });

  form.addEventListener("reset", function () {
    document.getElementById("record-id").value = "";
    document.getElementById("form-title").textContent = "Add / Edit Gear";
  });

  body.addEventListener("click", async function (e) {
    var btn = e.target.closest("button");
    if (!btn || !btn.dataset.id) return;
    var item = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id == btn.dataset.id) item = items[i];
    }
    if (!item) return;

    if (btn.className == "edit-b") {
      document.getElementById("record-id").value = item.id;
      document.getElementById("item-name").value = item.name || "";
      document.getElementById("serial-number").value = item.serial || "";
      document.getElementById("category").value = item.category || "";
      document.getElementById("status").value = item.status || "Available";
      document.getElementById("student-info").value = item.student || "";
      document.getElementById("checkout-date").value = item.date || "";
      document.getElementById("form-title").textContent = "Editing: " + item.name;
      msg.textContent = "Editing " + item.name + " - press Save to update";
      window.scrollTo(0, 0);
    }

    if (btn.className == "del-b") {
      if (!confirm("Delete " + item.name + "?")) return;
      try {
        await deleteDoc(doc(db, "gear", item.id));
        await deleteDoc(doc(db, "gearPrivate", item.id));
        msg.textContent = "Deleted " + item.name;
        form.reset();
      } catch (err) {
        msg.textContent = "Delete failed (" + err.code + ")";
      }
    }
  });
}
