/* ==========================================================
   QuadFind data layer (browser localStorage — zero trial data)
   All items, accounts, profile photos, and claims are created
   solely by real users.
   ========================================================== */
(function () {
  'use strict';

  // Purge legacy v1 trial/seed keys so old demo items never linger
  ['qf.items.v1', 'qf.users.v1', 'qf.session.v1', 'qf.claims.v1'].forEach(function (legacyKey) {
    try { localStorage.removeItem(legacyKey); } catch (e) { /* ignore */ }
  });

  var KEYS = {
    items: 'qf.items.v2',
    users: 'qf.users.v2',
    session: 'qf.session.v2',
    claims: 'qf.claims.v2'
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

  /* ---------- storage helpers ---------- */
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

  /* ---------- items (starts empty — no trial/seed items) ---------- */
  function getItems() { return read(KEYS.items, []); }
  function getItem(id) {
    var items = getItems();
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }
  function nextItemId() {
    var max = 1000;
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
      reporterName: data.reporterName || '',
      dateSeen: data.dateSeen || '',
      timeOfDay: data.timeOfDay || ''
    };
    items.unshift(item);
    if (!write(KEYS.items, items)) {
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

  /* ---------- users & profile photos ---------- */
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
  function addUser(name, email, password, avatar) {
    var users = getUsers();
    var user = {
      name: name.trim(),
      email: String(email).trim().toLowerCase(),
      pw: weakHash(password),
      avatar: avatar || null,
      verified: true,
      createdAt: Date.now()
    };
    users.push(user);
    if (!write(KEYS.users, users)) {
      user.avatar = null;
      write(KEYS.users, users);
    }
    return user;
  }
  function updateUser(email, patch) {
    var e = String(email).trim().toLowerCase();
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].email === e) {
        for (var k in patch) users[i][k] = patch[k];
        if (!write(KEYS.users, users)) return null;
        var sess = getSession();
        if (sess && sess.email === e) {
          setSession(users[i]);
        }
        return users[i];
      }
    }
    return null;
  }
  function checkPassword(user, password) { return user.pw === weakHash(password); }

  /* ---------- session ---------- */
  function getSession() {
    var s = read(KEYS.session, null);
    if (!s || !s.email) return null;
    var u = findUser(s.email);
    if (u) {
      return { name: u.name, email: u.email, avatar: u.avatar || null, verified: !!u.verified };
    }
    return s;
  }
  function setSession(user) {
    write(KEYS.session, {
      name: user.name,
      email: user.email,
      avatar: user.avatar || null,
      verified: !!user.verified
    });
  }
  function clearSession() { try { localStorage.removeItem(KEYS.session); } catch (e) { /* ignore */ } }

  /* ---------- claims ---------- */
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
      claimantName: data.claimantName || '',
      type: data.type,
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
    getUsers: getUsers, findUser: findUser, addUser: addUser, updateUser: updateUser, checkPassword: checkPassword,
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    getAllClaims: getAllClaims, getClaimsFor: getClaimsFor, findClaim: findClaim,
    addClaim: addClaim, updateClaim: updateClaim, deleteClaim: deleteClaim
  };
})();
