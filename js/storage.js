/* ==========================================================
   QuadFind data layer — Zero trial data.
   1. Primary: Shared Cloud PostgreSQL via Vercel Function (/api/data -> Neon)
   2. Secondary: Direct Supabase PostgREST (when configured in js/config.js)
   3. Fast local cache & offline fallback: browser localStorage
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
    claims: 'qf.claims.v2',
    synced: 'qf.synced.v2'
  };

  var API_DATA = '/api/data';
  var REMOTE_API_DATA = 'https://quadfind.vercel.app/api/data';
  var cloudConnected = false;

  var CATEGORIES = ['Electronics', 'Drinkware', 'Bags & Gear', 'IDs & Keys', 'Clothing', 'Other'];
  var BUILDINGS = [
    'Opoku Ware Hall',
    'First Gate Security Checkpoint',
    'Second Gate Security Checkpoint',
    'Executive Student Association Building'
  ];
  var CATEGORY_ICONS = {
    'Electronics': 'devices',
    'Drinkware': 'local_drink',
    'Bags & Gear': 'backpack',
    'IDs & Keys': 'key',
    'Clothing': 'checkroom',
    'Other': 'category'
  };
  var DESKS = [
    { name: 'Opoku Ware Hall', note: 'Hall pickup desk and lost-item turn-ins.', hours: 'Mon\u2013Fri \u00B7 7:00 AM \u2013 5:30 PM' },
    { name: 'First Gate Security Checkpoint', note: 'Main gate round-the-clock security pickup & drop-off.', hours: '24/7' },
    { name: 'Second Gate Security Checkpoint', note: 'Second gate round-the-clock security pickup & drop-off.', hours: '24/7' },
    { name: 'Executive Student Association Building', note: 'Student association office pickup & verification desk.', hours: 'Mon\u2013Fri \u00B7 8:00 AM \u2013 3:30 PM' }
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
  function emitDataChange() {
    if (typeof document !== 'undefined' && typeof CustomEvent === 'function') {
      document.dispatchEvent(new CustomEvent('qf:datasync'));
    }
  }

  function markSynced(kind, id) {
    var m = read(KEYS.synced, { users: {}, items: {}, claims: {} });
    if (!m[kind]) m[kind] = {};
    m[kind][id] = 1;
    write(KEYS.synced, m);
  }

  /* ---------- Vercel Function (/api/data -> Neon Postgres) sync ---------- */
  function apiFetch(url, opts) {
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function apiPost(payload) {
    if (window.QF_TEST_MODE || typeof fetch !== 'function') {
      return Promise.resolve(null);
    }
    var opts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    };
    if (window.location.protocol === 'file:') {
      return apiFetch(REMOTE_API_DATA, opts).catch(function () { return null; });
    }
    return apiFetch(API_DATA, opts).catch(function () {
      return apiFetch(REMOTE_API_DATA, opts).catch(function () { return null; });
    });
  }

  function syncFromCloud() {
    if (window.QF_TEST_MODE || typeof fetch !== 'function') {
      return Promise.resolve(false);
    }
    var req = window.location.protocol === 'file:'
      ? apiFetch(REMOTE_API_DATA, { method: 'GET', cache: 'no-store' })
      : apiFetch(API_DATA, { method: 'GET', cache: 'no-store' }).catch(function () {
          return apiFetch(REMOTE_API_DATA, { method: 'GET', cache: 'no-store' });
        });
    return req
      .then(function (data) {
        if (!data || !data.ok || !data.connected) return false;
        cloudConnected = true;

        var synced = read(KEYS.synced, { users: {}, items: {}, claims: {} });
        synced.users = synced.users || {};
        synced.items = synced.items || {};
        synced.claims = synced.claims || {};

        var remoteUsersMap = {};
        (data.users || []).forEach(function (u) { remoteUsersMap[u.email] = 1; synced.users[u.email] = 1; });
        var remoteItemsMap = {};
        (data.items || []).forEach(function (it) { remoteItemsMap[it.id] = 1; synced.items[it.id] = 1; });
        var remoteClaimsMap = {};
        (data.claims || []).forEach(function (c) { remoteClaimsMap[c.id] = 1; synced.claims[c.id] = 1; });

        /* Upload any pre-existing local records created on this device before cloud DB connected */
        var unsyncedUsers = getUsers().filter(function (u) { return !remoteUsersMap[u.email] && !synced.users[u.email]; });
        var unsyncedItems = getItems().filter(function (it) { return !remoteItemsMap[it.id] && !synced.items[it.id]; });
        var unsyncedClaims = getAllClaims().filter(function (c) { return !remoteClaimsMap[c.id] && !synced.claims[c.id]; });

        if (unsyncedUsers.length || unsyncedItems.length || unsyncedClaims.length) {
          unsyncedUsers.forEach(function (u) { synced.users[u.email] = 1; });
          unsyncedItems.forEach(function (it) { synced.items[it.id] = 1; });
          unsyncedClaims.forEach(function (c) { synced.claims[c.id] = 1; });
          write(KEYS.synced, synced);
          return apiPost({
            op: 'sync_local',
            users: unsyncedUsers,
            items: unsyncedItems,
            claims: unsyncedClaims
          }).then(function () { return syncFromCloud(); });
        }

        var now = Date.now();
        var mergedItems = (data.items || []).slice();
        getItems().forEach(function (it) {
          if (!remoteItemsMap[it.id] && synced.items[it.id] && (now - (it.createdAt || 0) < 15000)) {
            mergedItems.unshift(it);
          }
        });
        var mergedUsers = (data.users || []).slice();
        getUsers().forEach(function (u) {
          if (!remoteUsersMap[u.email] && synced.users[u.email] && (now - (u.createdAt || 0) < 15000)) {
            mergedUsers.push(u);
          }
        });
        var mergedClaims = (data.claims || []).slice();
        getAllClaims().forEach(function (c) {
          if (!remoteClaimsMap[c.id] && synced.claims[c.id] && (now - (c.createdAt || 0) < 15000)) {
            mergedClaims.unshift(c);
          }
        });

        write(KEYS.synced, synced);
        write(KEYS.items, mergedItems);
        write(KEYS.users, mergedUsers);
        write(KEYS.claims, mergedClaims);
        document.dispatchEvent(new CustomEvent('qf:datasync'));
        document.dispatchEvent(new CustomEvent('qf:authchange'));
        return true;
      })
      .catch(function () { return false; });
  }

  /* ---------- Supabase PostgreSQL REST sync (optional secondary) ---------- */
  function sbConfig() {
    var c = window.QF_CONFIG || {};
    if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY) return null;
    return { url: c.SUPABASE_URL.replace(/\/+$/, ''), key: c.SUPABASE_ANON_KEY };
  }
  function sbFetch(path, opts) {
    if (window.QF_TEST_MODE) return Promise.resolve(null);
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
    if (sbConfig()) {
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
              name: u.name, email: u.email, phone: u.phone || '', pw: u.pw,
              avatar: u.avatar || null, verified: !!u.verified,
              studentVerified: !!u.student_verified,
              studentId: u.student_id || '',
              studentIdCard: u.student_id_card || null,
              department: u.department || '',
              hall: u.hall || '',
              smsAlerts: u.sms_alerts !== false,
              createdAt: Number(u.created_at)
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
    return syncFromCloud();
  }

  /* Initial sync + refresh when tab regains focus + background poll every 20s */
  var initialSyncPending = (typeof fetch === 'function' && typeof window !== 'undefined' && window.location && window.location.protocol !== 'file:' && !window.QF_TEST_MODE);
  Promise.resolve(syncFromSupabase()).then(function () {
    if (initialSyncPending) {
      initialSyncPending = false;
      if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('qf:datasync'));
    }
  }, function () {
    if (initialSyncPending) {
      initialSyncPending = false;
      if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('qf:datasync'));
    }
  });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') syncFromSupabase();
    });
    setInterval(function () {
      if (document.visibilityState === 'visible') syncFromSupabase();
    }, 20000);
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
    var photoDropped = false;
    if (!write(KEYS.items, items)) {
      item.photo = null;
      items[0] = item;
      var ok = write(KEYS.items, items);
      if (!ok) return { ok: false, item: item, photoDropped: true };
      photoDropped = true;
    }
    markSynced('items', item.id);
    apiPost({ op: 'upsert_item', item: item }).then(function (res) {
      if (res && res.ok && res.id && res.id !== item.id) {
        markSynced('items', res.id);
        syncFromCloud();
      }
    });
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
    emitDataChange();
    return { ok: true, item: item, photoDropped: photoDropped };
  }
  function updateItem(id, patch) {
    var items = getItems();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) {
        for (var k in patch) items[i][k] = patch[k];
        write(KEYS.items, items);
        apiPost({ op: 'update_item', id: id, patch: patch });
        sbFetch('qf_items?id=eq.' + encodeURIComponent(id), { method: 'PATCH', prefer: 'return=minimal', body: patch });
        emitDataChange();
        return items[i];
      }
    }
    return null;
  }
  function deleteItem(id) {
    write(KEYS.items, getItems().filter(function (it) { return it.id !== id; }));
    write(KEYS.claims, getAllClaims().filter(function (c) { return c.itemId !== id; }));
    apiPost({ op: 'delete_item', id: id });
    sbFetch('qf_items?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    emitDataChange();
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
  function addUser(name, email, password, avatar, phone) {
    var users = getUsers();
    var user = {
      name: name.trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone || '').trim(),
      pw: weakHash(password),
      avatar: avatar || null,
      verified: true,
      studentVerified: false,
      studentId: '',
      studentIdCard: null,
      department: '',
      hall: '',
      smsAlerts: true,
      createdAt: Date.now()
    };
    users.push(user);
    if (!write(KEYS.users, users)) {
      user.avatar = null;
      write(KEYS.users, users);
    }
    markSynced('users', user.email);
    apiPost({ op: 'upsert_user', user: user });
    sbFetch('qf_users', {
      method: 'POST', prefer: 'return=minimal',
      body: {
        email: user.email, name: user.name, phone: user.phone, pw: user.pw, avatar: user.avatar,
        verified: user.verified, student_verified: user.studentVerified,
        student_id: user.studentId, student_id_card: user.studentIdCard, department: user.department, hall: user.hall,
        created_at: user.createdAt
      }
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
        apiPost({ op: 'update_user', email: e, patch: patch });
        var sbPatch = {};
        if (patch.name !== undefined) sbPatch.name = patch.name;
        if (patch.phone !== undefined) sbPatch.phone = patch.phone;
        if (patch.avatar !== undefined) sbPatch.avatar = patch.avatar;
        if (patch.studentVerified !== undefined) sbPatch.student_verified = !!patch.studentVerified;
        if (patch.studentId !== undefined) sbPatch.student_id = patch.studentId;
        if (patch.studentIdCard !== undefined) sbPatch.student_id_card = patch.studentIdCard;
        if (patch.department !== undefined) sbPatch.department = patch.department;
        if (patch.hall !== undefined) sbPatch.hall = patch.hall;
        if (patch.smsAlerts !== undefined) sbPatch.sms_alerts = !!patch.smsAlerts;
        sbFetch('qf_users?email=eq.' + encodeURIComponent(e), { method: 'PATCH', prefer: 'return=minimal', body: sbPatch });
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
      return {
        name: u.name, email: u.email, phone: u.phone || '', avatar: u.avatar || null,
        verified: !!u.verified,
        studentVerified: !!u.studentVerified,
        studentId: u.studentId || '',
        studentIdCard: u.studentIdCard || null,
        department: u.department || '',
        hall: u.hall || '',
        smsAlerts: u.smsAlerts !== false
      };
    }
    return s;
  }
  function setSession(user) {
    write(KEYS.session, {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      avatar: user.avatar || null,
      verified: !!user.verified,
      studentVerified: !!user.studentVerified,
      studentId: user.studentId || '',
      studentIdCard: user.studentIdCard || null,
      department: user.department || '',
      hall: user.hall || '',
      smsAlerts: user.smsAlerts !== false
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
    markSynced('claims', claim.id);
    apiPost({ op: 'upsert_claim', claim: claim });
    sbFetch('qf_claims', {
      method: 'POST', prefer: 'return=minimal',
      body: {
        id: claim.id, item_id: claim.itemId, email: claim.email,
        claimant_name: claim.claimantName, type: claim.type,
        answer: claim.answer, status: claim.status, created_at: claim.createdAt
      }
    });
    emitDataChange();
    return claim;
  }
  function updateClaim(id, patch) {
    var all = getAllClaims();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) {
        for (var k in patch) all[i][k] = patch[k];
        write(KEYS.claims, all);
        apiPost({ op: 'update_claim', id: id, patch: patch });
        sbFetch('qf_claims?id=eq.' + encodeURIComponent(id), { method: 'PATCH', prefer: 'return=minimal', body: patch });
        emitDataChange();
        return all[i];
      }
    }
    return null;
  }
  function deleteClaim(id) {
    write(KEYS.claims, getAllClaims().filter(function (c) { return c.id !== id; }));
    apiPost({ op: 'delete_claim', id: id });
    sbFetch('qf_claims?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    emitDataChange();
  }

  /* ---------- pending incoming claims counter (for live nav badge) ---------- */
  function getPendingIncomingCount(email) {
    var cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return 0;
    var activeOwnedIds = {};
    getItems().forEach(function (it) {
      if (String(it.reporter || '').trim().toLowerCase() === cleanEmail && it.status !== 'Returned') {
        activeOwnedIds[it.id] = true;
      }
    });
    var count = 0;
    getAllClaims().forEach(function (c) {
      if (activeOwnedIds[c.itemId] && c.status === 'Pending' && String(c.email || '').trim().toLowerCase() !== cleanEmail) {
        count++;
      }
    });
    return count;
  }

  /* ---------- smart Lost <-> Found auto-matching engine ---------- */
  var MATCH_STOP_WORDS = {
    a: 1, an: 1, and: 1, are: 1, at: 1, by: 1, for: 1, from: 1, has: 1, have: 1,
    i: 1, in: 1, is: 1, it: 1, item: 1, lost: 1, found: 1, my: 1, near: 1, of: 1,
    on: 1, or: 1, that: 1, the: 1, this: 1, to: 1, was: 1, were: 1, with: 1,
    hall: 1, room: 1, campus: 1, building: 1, pickup: 1, desk: 1
  };

  function tokenizeMatchText(text) {
    var raw = String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
    var seen = {};
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var w = raw[i];
      if (w.length < 2 || MATCH_STOP_WORDS[w] || seen[w]) continue;
      seen[w] = true;
      out.push(w);
    }
    return out;
  }

  function tokenOverlap(tokensA, tokensB) {
    if (!tokensA.length || !tokensB.length) return [];
    var matched = [];
    for (var i = 0; i < tokensA.length; i++) {
      var a = tokensA[i];
      for (var j = 0; j < tokensB.length; j++) {
        var b = tokensB[j];
        if (a === b || (a.length >= 4 && b.length >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0))) {
          matched.push(a);
          break;
        }
      }
    }
    return matched;
  }

  function findMatches(source, opts) {
    if (!source) return [];
    var status = String(source.status || '');
    var targetStatus = status === 'Lost' ? 'Found' : (status === 'Found' ? 'Lost' : '');
    if (!targetStatus) return [];

    opts = opts || {};
    var limit = opts.limit != null ? opts.limit : 3;
    var minScore = opts.minScore != null ? opts.minScore : 25;

    var srcTitleTokens = tokenizeMatchText(source.title);
    var srcDetailTokens = tokenizeMatchText((source.title || '') + ' ' + (source.details || ''));
    var srcLocTokens = tokenizeMatchText((source.building || '') + ' ' + (source.location || ''));
    var srcBuilding = String(source.building || '').trim().toLowerCase();
    var srcCategory = String(source.category || '').trim();

    if (!srcTitleTokens.length && !srcDetailTokens.length && !srcBuilding) return [];

    var matches = [];
    getItems().forEach(function (cand) {
      if (cand.status !== targetStatus) return;
      if (source.id && cand.id === source.id) return;

      var score = 0;
      var reasons = [];

      var candTitleTokens = tokenizeMatchText(cand.title);
      var candDetailTokens = tokenizeMatchText((cand.title || '') + ' ' + (cand.details || ''));
      var candLocTokens = tokenizeMatchText((cand.building || '') + ' ' + (cand.location || ''));
      var candBuilding = String(cand.building || '').trim().toLowerCase();

      var titleHits = tokenOverlap(srcTitleTokens, candTitleTokens);
      if (titleHits.length) {
        var denom = Math.max(1, Math.min(srcTitleTokens.length, candTitleTokens.length));
        score += Math.min(45, Math.round((titleHits.length / denom) * 45));
        reasons.push('Keyword match: ' + titleHits.slice(0, 3).join(', '));
      }

      var detailHits = tokenOverlap(srcDetailTokens, candDetailTokens);
      if (detailHits.length > titleHits.length) {
        score += Math.min(15, (detailHits.length - titleHits.length) * 6);
        if (!titleHits.length) reasons.push('Description match: ' + detailHits.slice(0, 2).join(', '));
      }

      var hasTextMatch = detailHits.length > 0;

      if (srcCategory && cand.category === srcCategory) {
        score += hasTextMatch ? 25 : 20;
        reasons.push('Same category (' + cand.category + ')');
      }

      var locHits = tokenOverlap(srcLocTokens, candLocTokens);
      var sameBuilding = srcBuilding && candBuilding && (
        srcBuilding === candBuilding ||
        candBuilding.indexOf(srcBuilding) !== -1 ||
        srcBuilding.indexOf(candBuilding) !== -1
      );
      if (sameBuilding || locHits.length) {
        score += sameBuilding ? 20 : Math.min(15, locHits.length * 8);
        reasons.push('Near ' + (cand.building || cand.location));
      }

      /* Avoid noisy category-only matches unless location or keywords also align */
      if (!hasTextMatch && !sameBuilding && !locHits.length) return;

      score = Math.min(99, score);
      if (score >= minScore) {
        var label = score >= 65 ? 'Strong match' : (score >= 42 ? 'Good match' : 'Possible match');
        matches.push({
          item: cand,
          score: score,
          label: label,
          reasons: reasons
        });
      }
    });

    matches.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return (b.item.createdAt || 0) - (a.item.createdAt || 0);
    });
    return matches.slice(0, limit);
  }

  window.QF = window.QF || {};
  window.QF.data = {
    CATEGORIES: CATEGORIES,
    BUILDINGS: BUILDINGS,
    CATEGORY_ICONS: CATEGORY_ICONS,
    DESKS: DESKS,
    isCloudConnected: function () { return cloudConnected || !!sbConfig(); },
    isSupabaseConnected: function () { return cloudConnected || !!sbConfig(); },
    isInitialSyncPending: function () { return initialSyncPending; },
    syncFromCloud: syncFromCloud,
    syncFromSupabase: syncFromSupabase,
    getItems: getItems, getItem: getItem, addItem: addItem, updateItem: updateItem, deleteItem: deleteItem,
    getUsers: getUsers, findUser: findUser, addUser: addUser, updateUser: updateUser, checkPassword: checkPassword,
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    getAllClaims: getAllClaims, getClaimsFor: getClaimsFor, findClaim: findClaim,
    addClaim: addClaim, updateClaim: updateClaim, deleteClaim: deleteClaim,
    getPendingIncomingCount: getPendingIncomingCount,
    findMatches: findMatches
  };
})();
