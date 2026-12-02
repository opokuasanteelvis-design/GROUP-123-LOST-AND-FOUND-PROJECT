/* ==========================================================
   QuadFind data layer (Version 1: browser localStorage)
   Everything the UI needs from "the server" goes through
   QF.data, so a real backend can replace this file later.
   ========================================================== */
(function () {
  'use strict';

  var KEYS = {
    items: 'qf.items.v1',
    users: 'qf.users.v1',
    session: 'qf.session.v1',
    claims: 'qf.claims.v1'
  };

  var CATEGORIES = ['Electronics', 'Drinkware', 'Bags & Gear', 'IDs & Keys', 'Clothing', 'Other'];
  var BUILDINGS = ['Science Library', 'North Gym', 'Student Union', 'Engineering Hall', 'Dining Commons'];
  var CATEGORY_ICONS = {
    'Electronics': 'devices',
    'Drinkware': 'local_drink',
    'Bags & Gear': 'backpack',
    'IDs & Keys': 'key',
    'Clothing': 'checkroom',
    'Other': 'category'
  };
  var DESKS = [
    { name: 'Student Union Desk', note: 'Central drop-off for IDs, keys, and wallets.', hours: 'Mon\u2013Sun \u00B7 7:00 AM \u2013 11:00 PM' },
    { name: 'Science Library Desk', note: 'Chargers, earbuds, and study room gear.', hours: 'Mon\u2013Fri \u00B7 8:00 AM \u2013 Midnight' },
    { name: 'North Gym Desk', note: 'Water bottles, gym bags, and locker keys.', hours: 'Daily \u00B7 6:00 AM \u2013 10:00 PM' }
  ];

  // ---------- storage helpers ----------
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- seed data (first visit only) ----------
  function seedItems() {
    var now = Date.now();
    function m(min) { return now - min * 60000; }
    return [
      { id: '#QF-4082', title: 'AirPods Pro (2nd Gen)', status: 'Found', category: 'Electronics', building: 'Science Library', location: '3rd floor quiet study table, Science Library.', createdAt: m(14), question: 'What engraved initials or sticker is on the charging case?', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4079', title: 'Matte Green Hydro Flask', status: 'Found', category: 'Drinkware', building: 'North Gym', location: 'Left by court 2 bleachers at North Gym.', createdAt: m(42), question: 'Which national park sticker is on the back of the bottle?', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4076', title: 'TI-84 Plus CE Calculator', status: 'Lost', category: 'Electronics', building: 'Engineering Hall', location: 'Missing after Calc II lecture in Room 202.', createdAt: m(60), question: '', details: 'Initials written on the back slide cover.', photo: null, reporter: 'seed' },
      { id: '#QF-4074', title: 'Olive Canvas Backpack', status: 'Returned', category: 'Bags & Gear', building: 'Student Union', location: 'Picked up by owner at Student Union Desk.', createdAt: m(120), question: 'Already returned and verified.', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4071', title: 'Dorm Key Ring & Lanyard', status: 'Found', category: 'IDs & Keys', building: 'Student Union', location: 'Found on patio bench outside Student Union.', createdAt: m(180), question: 'What color is the woven lanyard attached to the ring?', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4068', title: 'USB-C 65W Laptop Charger', status: 'Found', category: 'Electronics', building: 'Science Library', location: 'Turned in at 1st floor circulation desk.', createdAt: m(300), question: 'What brand or cable tie color is wrapped around the cord?', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4066', title: 'Charcoal Zip Hoodie', status: 'Found', category: 'Clothing', building: 'Dining Commons', location: 'Draped over a chair near the east entrance.', createdAt: m(420), question: 'What logo or patch is on the left sleeve?', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4063', title: 'Student ID Card', status: 'Returned', category: 'IDs & Keys', building: 'Engineering Hall', location: 'Collected from the lobby desk by its owner.', createdAt: m(540), question: 'Already returned and verified.', details: '', photo: null, reporter: 'seed' },
      { id: '#QF-4060', title: 'Silver Wristwatch', status: 'Lost', category: 'Other', building: 'North Gym', location: 'Last seen in the men\u2019s locker room, bench 4.', createdAt: m(1500), question: '', details: 'Engraved on the back with a graduation date.', photo: null, reporter: 'seed' },
      { id: '#QF-4058', title: 'Wireless Mouse', status: 'Returned', category: 'Electronics', building: 'Science Library', location: 'Returned at the 1st floor circulation desk.', createdAt: m(2700), question: 'Already returned and verified.', details: '', photo: null, reporter: 'seed' }
    ];
  }

  function ensureSeeded() {
    if (!read(KEYS.items, null)) write(KEYS.items, seedItems());
  }
  ensureSeeded();

  // ---------- items ----------
  function getItems() { return read(KEYS.items, []); }
  function getItem(id) {
    var items = getItems();
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }
  function nextItemId() {
    var max = 4000;
    getItems().forEach(function (it) {
      var n = parseInt(String(it.id).replace(/\D/g, ''), 10);
      if (n > max) max = n;
    });
    return '#QF-' + (max + 1);
  }
  function addItem(data) {
    var items = getItems();
    var item = {
      id: nextItemId(),
      title: data.title,
      status: data.status,
      category: data.category,
      building: data.building,
      location: data.location,
      createdAt: Date.now(),
      question: data.question || '',
      details: data.details || '',
      photo: data.photo || null,
      reporter: data.reporter,
      dateSeen: data.dateSeen || '',
      timeOfDay: data.timeOfDay || ''
    };
    items.unshift(item);
    if (!write(KEYS.items, items)) {
      // Most likely the browser storage quota: retry without the photo.
      item.photo = null;
      items[0] = item;
      var ok = write(KEYS.items, items);
      return { ok: ok, item: item, photoDropped: true };
    }
    return { ok: true, item: item, photoDropped: false };
  }
  function updateItem(id, patch) {
    var items = getItems();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) {
        for (var k in patch) items[i][k] = patch[k];
        write(KEYS.items, items);
        return items[i];
      }
    }
    return null;
  }
  function deleteItem(id) {
    write(KEYS.items, getItems().filter(function (it) { return it.id !== id; }));
    write(KEYS.claims, getAllClaims().filter(function (c) { return c.itemId !== id; }));
  }

  // ---------- users (demo only, not secure) ----------
  // NOTE: passwords are only "hashed" with a trivial function so they are
  // not stored in plain text. This is a front-end prototype, not real auth.
  function weakHash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h.toString(16);
  }
  function getUsers() { return read(KEYS.users, []); }
  function findUser(email) {
    var e = String(email).trim().toLowerCase();
    var users = getUsers();
    for (var i = 0; i < users.length; i++) if (users[i].email === e) return users[i];
    return null;
  }
  function addUser(name, email, password) {
    var users = getUsers();
    var user = { name: name.trim(), email: String(email).trim().toLowerCase(), pw: weakHash(password), createdAt: Date.now() };
    users.push(user);
    write(KEYS.users, users);
    return user;
  }
  function checkPassword(user, password) { return user.pw === weakHash(password); }

  // ---------- session ----------
  function getSession() { return read(KEYS.session, null); }
  function setSession(user) { write(KEYS.session, { name: user.name, email: user.email }); }
  function clearSession() { try { localStorage.removeItem(KEYS.session); } catch (e) { /* ignore */ } }

  // ---------- claims ----------
  function getAllClaims() { return read(KEYS.claims, []); }
  function getClaimsFor(email) {
    return getAllClaims().filter(function (c) { return c.email === email; });
  }
  function findClaim(itemId, email) {
    var all = getAllClaims();
    for (var i = 0; i < all.length; i++) if (all[i].itemId === itemId && all[i].email === email) return all[i];
    return null;
  }
  function addClaim(data) {
    var all = getAllClaims();
    var claim = {
      id: 'C-' + Date.now().toString(36),
      itemId: data.itemId,
      email: data.email,
      type: data.type, // 'claim' (found item) or 'lead' (lost item)
      answer: data.answer,
      status: 'Pending',
      createdAt: Date.now()
    };
    all.unshift(claim);
    write(KEYS.claims, all);
    return claim;
  }
  function updateClaim(id, patch) {
    var all = getAllClaims();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) {
        for (var k in patch) all[i][k] = patch[k];
        write(KEYS.claims, all);
        return all[i];
      }
    }
    return null;
  }
  function deleteClaim(id) {
    write(KEYS.claims, getAllClaims().filter(function (c) { return c.id !== id; }));
  }

  window.QF = window.QF || {};
  window.QF.data = {
    CATEGORIES: CATEGORIES,
    BUILDINGS: BUILDINGS,
    CATEGORY_ICONS: CATEGORY_ICONS,
    DESKS: DESKS,
    getItems: getItems, getItem: getItem, addItem: addItem, updateItem: updateItem, deleteItem: deleteItem,
    getUsers: getUsers, findUser: findUser, addUser: addUser, checkPassword: checkPassword,
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    getAllClaims: getAllClaims, getClaimsFor: getClaimsFor, findClaim: findClaim,
    addClaim: addClaim, updateClaim: updateClaim, deleteClaim: deleteClaim
  };
})();
