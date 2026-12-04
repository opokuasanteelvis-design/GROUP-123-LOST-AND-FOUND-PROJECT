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

  /* ---------- Supabase PostgreSQL REST sync (when configured in js/config.js) ---------- */
  function sbConfig() {
    var c = window.QF_CONFIG || {};
    if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY) return null;
    return { url: c.SUPABASE_URL.replace(/\/+$/, ''), key: c.SUPABASE_ANON_KEY };
  }
  function sbFetch(path, opts) {
    var sb = sbConfig();
    if (!sb || typeof fetch !== 'function') return Promise.resolve(null);
    opts = opts || {};
    var headers = {
      'apikey': sb.key,
      'Authorization': 'Bearer ' + sb.key,
      'Content-Type': 'application/json'
    };
    if (opts.prefer) headers['Prefer'] = opts.prefer;
    return fetch(sb.url + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      if (!r.ok) return null;
      return r.status === 204 ? true : r.json().catch(function () { return true; });
    }).catch(function () { return null; });
  }
  function syncFromSupabase() {
    if (!sbConfig()) return Promise.resolve(false);
    return Promise.all([
      sbFetch('qf_items?select=*&order=created_at.desc'),
      sbFetch('qf_users?select=*'),
      sbFetch('qf_claims?select=*&order=created_at.desc')
    ]).then(function (res) {
      if (Array.isArray(res[0])) {
        write(KEYS.items, res[0].map(function (r) {
          return {
            id: r.id, title: r.title, status: r.status, category: r.category,
            building: r.building, location: r.location, createdAt: Number(r.created_at),
            question: r.question || '', details: r.details || '', photo: r.photo || null,
            reporter: r.reporter, reporterName: r.reporter_name || '',
            dateSeen: r.date_seen || '', timeOfDay: r.time_of_day || ''
          };
        }));
      }
      if (Array.isArray(res[1])) {
        write(KEYS.users, res[1].map(function (u) {
          return {
            name: u.name, email: u.email, pw: u.pw,
            avatar: u.avatar || null, verified: !!u.verified, createdAt: Number(u.created_at)
          };
        }));
      }
      if (Array.isArray(res[2])) {
        write(KEYS.claims, res[2].map(function (c) {
          return {
            id: c.id, itemId: c.item_id, email: c.email,
            claimantName: c.claimant_name || '', type: c.type,
            answer: c.answer, status: c.status, createdAt: Number(c.created_at)
          };
        }));
      }
      document.dispatchEvent(new CustomEvent('qf:authchange'));
      return true;
    });
  }
  syncFromSupabase();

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
    sbFetch('qf_items', {
      method: 'POST', prefer: 'return=minimal',
      body: {
        id: item.id, title: item.title, status: item.status, category: item.category,
        building: item.building, location: item.location, created_at: item.createdAt,
        question: item.question, details: item.details, photo: item.photo,
        reporter: item.reporter, reporter_name: item.reporterName,
        date_seen: item.dateSeen, time_of_day: item.timeOfDay
      }
    });
    return { ok: true, item: item, photoDropped: false };
  }
  function updateItem(id, patch) {
    var items = getItems();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) {
        for (var k in patch) items[i][k] = patch[k];
        write(KEYS.items, items);
        sbFetch('qf_items?id=eq.' + encodeURIComponent(id), { method: 'PATCH', prefer: 'return=minimal', body: patch });
        return items[i];
      }
    }
    return null;
  }
  function deleteItem(id) {
    write(KEYS.items, getItems().filter(function (it) { return it.id !== id; }));
    write(KEYS.claims, getAllClaims().filter(function (c) { return c.itemId !== id; }));
    sbFetch('qf_items?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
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
    sbFetch('qf_users', {
      method: 'POST', prefer: 'return=minimal',
      body: { email: user.email, name: user.name, pw: user.pw, avatar: user.avatar, verified: user.verified, created_at: user.createdAt }
    });
    return user;
  }
  function updateUser(email, patch) {
    var e = String(email).trim().toLowerCase();
    var users = getUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].email === e) {
        for (var k in patch) users[i][k] = patch[k];
        if (!write(KEYS.users, users)) return null;
        sbFetch('qf_users?email=eq.' + encodeURIComponent(e), { method: 'PATCH', prefer: 'return=minimal', body: patch });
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
    sbFetch('qf_claims', {
      method: 'POST', prefer: 'return=minimal',
      body: {
        id: claim.id, item_id: claim.itemId, email: claim.email,
        claimant_name: claim.claimantName, type: claim.type,
        answer: claim.answer, status: claim.status, created_at: claim.createdAt
      }
    });
    return claim;
  }
  function updateClaim(id, patch) {
    var all = getAllClaims();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) {
        for (var k in patch) all[i][k] = patch[k];
        write(KEYS.claims, all);
        sbFetch('qf_claims?id=eq.' + encodeURIComponent(id), { method: 'PATCH', prefer: 'return=minimal', body: patch });
        return all[i];
      }
    }
    return null;
  }
  function deleteClaim(id) {
    write(KEYS.claims, getAllClaims().filter(function (c) { return c.id !== id; }));
    sbFetch('qf_claims?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
  }

  window.QF = window.QF || {};
  window.QF.data = {
    CATEGORIES: CATEGORIES,
    BUILDINGS: BUILDINGS,
    CATEGORY_ICONS: CATEGORY_ICONS,
    DESKS: DESKS,
    isSupabaseConnected: function () { return !!sbConfig(); },
    syncFromSupabase: syncFromSupabase,
    getItems: getItems, getItem: getItem, addItem: addItem, updateItem: updateItem, deleteItem: deleteItem,
    getUsers: getUsers, findUser: findUser, addUser: addUser, updateUser: updateUser, checkPassword: checkPassword,
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    getAllClaims: getAllClaims, getClaimsFor: getClaimsFor, findClaim: findClaim,
    addClaim: addClaim, updateClaim: updateClaim, deleteClaim: deleteClaim
  };
})();
