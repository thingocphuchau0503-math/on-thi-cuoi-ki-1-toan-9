(() => {
  // src/app/store.js
  var CFG = window.APP_CONFIG || {};
  function deepMerge(t, s) {
    for (const k of Object.keys(s)) {
      const v = s[k];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        if (!t[k] || typeof t[k] !== "object") t[k] = {};
        deepMerge(t[k], v);
      } else t[k] = v;
    }
    return t;
  }
  function createDemoStore() {
    const KEY = "ontoan9_demo_v1";
    const bc = "BroadcastChannel" in window ? new BroadcastChannel(KEY) : null;
    const subs = /* @__PURE__ */ new Set();
    const load = () => {
      try {
        return JSON.parse(localStorage.getItem(KEY)) || {};
      } catch {
        return {};
      }
    };
    let db = load();
    db.students ||= {};
    db.submissions ||= {};
    db.images ||= {};
    db.assignments ||= {};
    const save = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(db));
      } catch (e) {
        alert("B\u1ED9 nh\u1EDB tr\xECnh duy\u1EC7t \u0111\xE3 \u0111\u1EA7y (ch\u1EBF \u0111\u1ED9 th\u1EED ch\u1EC9 l\u01B0u \u0111\u01B0\u1EE3c \xEDt \u1EA3nh). H\xE3y c\xE0i Firebase \u0111\u1EC3 d\xF9ng th\u1EADt.");
        throw e;
      }
      bc && bc.postMessage("x");
      notify();
    };
    const notify = () => subs.forEach((f) => f());
    const reload = () => {
      db = load();
      db.students ||= {};
      db.submissions ||= {};
      db.images ||= {};
      db.assignments ||= {};
      notify();
    };
    bc && (bc.onmessage = reload);
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) reload();
    });
    const watch = (fn) => {
      subs.add(fn);
      fn();
      return () => subs.delete(fn);
    };
    const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    const clone = (x) => JSON.parse(JSON.stringify(x));
    return {
      kind: "demo",
      async ensureStudentAuth() {
        return "demo";
      },
      async teacherSignIn(email, pw) {
        if (pw !== (CFG.demoTeacherPassword || "giaovien")) throw new Error("Sai m\u1EADt kh\u1EA9u");
        sessionStorage.setItem("gv", "1");
        location.reload();
      },
      async teacherSignOut() {
        sessionStorage.removeItem("gv");
        location.reload();
      },
      onAuth(cb) {
        setTimeout(() => cb(sessionStorage.getItem("gv") ? { email: "giaovien (ch\u1EBF \u0111\u1ED9 th\u1EED)" } : null));
        return () => {
        };
      },
      async mergeStudent(sid, data) {
        db.students[sid] = deepMerge(db.students[sid] || {}, clone(data));
        save();
      },
      watchStudent(sid, cb) {
        return watch(() => cb(db.students[sid] ? clone(db.students[sid]) : null));
      },
      watchStudents(cls, cb) {
        return watch(() => cb(Object.entries(db.students).filter(([, s]) => !cls || s.cls === cls).map(([id, s]) => ({ id, ...clone(s) }))));
      },
      async deleteStudent(sid) {
        delete db.students[sid];
        save();
      },
      async resetStudent(sid, patch) {
        if (db.students[sid]) {
          db.students[sid] = deepMerge(db.students[sid], clone(patch));
          save();
        }
      },
      async createSubmission(meta, images) {
        const id = uid();
        db.submissions[id] = { ...meta, nImages: images.length, createdAt: Date.now(), status: "cho" };
        db.images[id] = images;
        save();
        return id;
      },
      watchSubmissions(filter, cb) {
        return watch(() => cb(Object.entries(db.submissions).map(([id, s]) => ({ id, ...clone(s) })).filter((s) => (!filter.sid || s.sid === filter.sid) && (!filter.cls || s.cls === filter.cls)).sort((a, b) => b.createdAt - a.createdAt)));
      },
      async getSubmissionImages(id) {
        return db.images[id] || [];
      },
      async deleteSubmissionImages(id) {
        delete db.images[id];
        Object.assign(db.submissions[id], { nImages: 0, imagesDeleted: true });
        save();
      },
      async deleteSubmission(id) {
        delete db.images[id];
        delete db.submissions[id];
        save();
      },
      async gradeSubmission(id, g) {
        Object.assign(db.submissions[id], g, { status: "da_cham", gradedAt: Date.now() });
        save();
      },
      watchAssignments(cb) {
        return watch(() => cb(Object.entries(db.assignments).map(([id, a]) => ({ id, ...clone(a) })).sort((a, b) => b.createdAt - a.createdAt)));
      },
      async createAssignment(a) {
        db.assignments[uid()] = { ...a, createdAt: Date.now() };
        save();
      },
      async deleteAssignment(id) {
        delete db.assignments[id];
        save();
      }
    };
  }
  function createSheetStore(url) {
    const call = async (action, body = {}) => {
      const ac = new AbortController();
      const to = setTimeout(() => ac.abort(), 25e3);
      let r, j;
      try {
        r = await fetch(url, { method: "POST", body: JSON.stringify({ action, ...body }), headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow", signal: ac.signal });
      } catch (e) {
        throw new Error(e.name === "AbortError" ? "Google Trang t\xEDnh ph\u1EA3n h\u1ED3i qu\xE1 l\xE2u, th\u1EED l\u1EA1i sau \xEDt ph\xFAt." : "Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c Apps Script. Ki\u1EC3m tra m\u1EA1ng, v\xE0 khi Tri\u1EC3n khai ph\u1EA3i ch\u1ECDn \u201CNg\u01B0\u1EDDi c\xF3 quy\u1EC1n truy c\u1EADp: B\u1EA5t k\u1EF3 ai\u201D.");
      } finally {
        clearTimeout(to);
      }
      if (!r.ok) throw new Error("Apps Script tr\u1EA3 l\u1ED7i " + r.status + ". Ki\u1EC3m tra l\u1EA1i link trong js/config.js.");
      try {
        j = await r.json();
      } catch {
        throw new Error("Apps Script kh\xF4ng tr\u1EA3 \u0111\xFAng d\u1EEF li\u1EC7u. Ki\u1EC3m tra \u0111\xE3 d\xE1n \u0111\xFAng Code.gs v\xE0 tri\u1EC3n khai d\u1EA1ng \u1EE8ng d\u1EE5ng web.");
      }
      if (!j.ok) throw new Error(j.error || "L\u1ED7i m\xE1y ch\u1EE7");
      return j.data;
    };
    const clone = (x) => JSON.parse(JSON.stringify(x));
    const visible = () => document.visibilityState === "visible";
    function poll(fn, ms) {
      let stop = false, t = null;
      const tick = async () => {
        if (stop) return;
        if (visible()) {
          try {
            await fn();
          } catch (e) {
            console.warn(e);
          }
        }
        if (!stop) t = setTimeout(tick, ms);
      };
      const onVis = () => {
        if (visible() && !stop) {
          clearTimeout(t);
          tick();
        }
      };
      document.addEventListener("visibilitychange", onVis);
      tick();
      return { stop() {
        stop = true;
        clearTimeout(t);
        document.removeEventListener("visibilitychange", onVis);
      }, now() {
        clearTimeout(t);
        tick();
      } };
    }
    const me = {};
    const meCb = {};
    const pending = {};
    let flushing = false, timer = null;
    const notifyMe = (sid) => (meCb[sid] || []).forEach((f) => f(me[sid] ? clone(me[sid]) : null));
    async function flush() {
      if (flushing) return;
      flushing = true;
      timer = null;
      try {
        for (const sid of Object.keys(pending)) {
          const data = pending[sid];
          delete pending[sid];
          try {
            await call("mergeStudent", { sid, data });
          } catch (e) {
            pending[sid] = deepMerge(data, pending[sid] || {});
            console.warn("Th\u1EED l\u1EA1i sau", e.message);
            setTimeout(flush, 3e3 + Math.random() * 4e3);
            break;
          }
        }
      } finally {
        flushing = false;
        if (Object.keys(pending).length && !timer) timer = setTimeout(flush, 400);
      }
    }
    window.addEventListener("pagehide", () => {
      for (const sid of Object.keys(pending)) navigator.sendBeacon && navigator.sendBeacon(url, new Blob([JSON.stringify({ action: "mergeStudent", sid, data: pending[sid] })], { type: "text/plain" }));
    });
    const TPW = "gv_pw";
    let stuPoll = null, stuCbs = /* @__PURE__ */ new Set(), lastStudents = [];
    let asgPoll = null, asgCbs = /* @__PURE__ */ new Set();
    return {
      kind: "sheet",
      async ensureStudentAuth() {
        await call("ping");
        return "sheet";
      },
      async teacherSignIn(email, pw) {
        await call("checkTeacher", { pw });
        sessionStorage.setItem(TPW, pw);
        location.reload();
      },
      async teacherSignOut() {
        sessionStorage.removeItem(TPW);
        location.reload();
      },
      onAuth(cb) {
        setTimeout(() => cb(sessionStorage.getItem(TPW) ? { email: "gi\xE1o vi\xEAn" } : null));
        return () => {
        };
      },
      async mergeStudent(sid, data) {
        me[sid] = deepMerge(me[sid] || {}, clone(data));
        notifyMe(sid);
        pending[sid] = deepMerge(pending[sid] || {}, clone(data));
        if (!timer && !flushing) timer = setTimeout(flush, 400);
      },
      watchStudent(sid, cb) {
        (meCb[sid] ||= []).push(cb);
        if (me[sid]) cb(clone(me[sid]));
        call("getStudent", { sid }).then((d) => {
          me[sid] = deepMerge(d || {}, me[sid] || {});
          notifyMe(sid);
        }).catch((e) => console.warn(e));
        return () => {
          meCb[sid] = meCb[sid].filter((f) => f !== cb);
        };
      },
      watchStudents(cls, cb) {
        const f = () => cb(lastStudents.filter((s) => !cls || s.cls === cls).map((s) => ({ id: s.sid, ...s })));
        stuCbs.add(f);
        if (!stuPoll) stuPoll = poll(async () => {
          lastStudents = await call("listStudents", { pw: sessionStorage.getItem(TPW) });
          stuCbs.forEach((g) => g());
        }, (CFG.sheetPollSeconds || 8) * 1e3);
        else f();
        return () => stuCbs.delete(f);
      },
      async deleteStudent(sid) {
        await call("deleteStudent", { pw: sessionStorage.getItem(TPW), sid });
        stuPoll && stuPoll.now();
      },
      async resetStudent(sid, patch) {
        await call("mergeStudent", { sid, data: patch });
        stuPoll && stuPoll.now();
      },
      watchAssignments(cb) {
        let last = [];
        const f = () => cb(clone(last));
        const g = async () => {
          last = (await call("listAssignments")).sort((a, b) => b.createdAt - a.createdAt);
          f();
        };
        asgCbs.add(g);
        if (!asgPoll) asgPoll = poll(async () => {
          for (const h2 of asgCbs) await h2();
        }, 3e4);
        return () => asgCbs.delete(g);
      },
      async createAssignment(a) {
        await call("createAssignment", { pw: sessionStorage.getItem(TPW), a });
        asgPoll && asgPoll.now();
      },
      async deleteAssignment(id) {
        await call("deleteAssignment", { pw: sessionStorage.getItem(TPW), id });
        asgPoll && asgPoll.now();
      }
    };
  }
  var storePromise = null;
  function getStore() {
    if (!storePromise) {
      storePromise = (async () => {
        if (CFG.sheetUrl && /^https?:\/\//.test(CFG.sheetUrl)) return createSheetStore(CFG.sheetUrl.trim());
        return createDemoStore();
      })();
    }
    return storePromise;
  }

  // src/app/render.js
  var esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function md(text) {
    if (text == null) return "";
    const parts = String(text).split("$");
    return parts.map((p, i) => {
      if (i % 2 === 1) {
        try {
          return window.katex.renderToString(p, { throwOnError: false, strict: "ignore" });
        } catch {
          return esc(p);
        }
      }
      return esc(p).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    }).join("");
  }
  var h = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  var $ = (sel, root = document) => root.querySelector(sel);
  var $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  var escHtml = (s) => esc(String(s ?? ""));
  function units(exam) {
    const out = [];
    for (const q of exam.questions) {
      if (q.parts && q.parts.length) q.parts.forEach((p) => out.push({ key: q.id + p.id, label: q.id + p.id, q, part: p }));
      else out.push({ key: q.id, label: q.id, q, part: null });
    }
    return out;
  }
  function timeAgo(ts) {
    if (!ts) return "";
    const s = Math.round((Date.now() - ts) / 1e3);
    if (s < 60) return "v\u1EEBa xong";
    if (s < 3600) return Math.floor(s / 60) + " ph\xFAt tr\u01B0\u1EDBc";
    if (s < 86400) return Math.floor(s / 3600) + " gi\u1EDD tr\u01B0\u1EDBc";
    return new Date(ts).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  function clock(ts) {
    return ts ? new Date(ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
  }

  // src/app/teacher.js
  var CFG2 = window.APP_CONFIG;
  var D = window.DATA;
  var app = $("#app");
  var E15 = D.exams15;
  var HE = D.homeExams;
  var PR = D.practice;
  var ALL = Object.fromEntries([...E15, ...HE, ...PR].map((s) => [s.id, s]));
  var unitsOf = (id) => PR.find((p) => p.id === id) ? ALL[id].items.map((it) => ({ key: it.id, label: it.id, dapso: it.dapso })) : units(ALL[id]).map((u) => ({ ...u, dapso: u.part ? u.part.dapso : u.q.dapso }));
  var ONLINE_MS = 3 * 60 * 1e3;
  var store;
  var students = [];
  var assigns = [];
  var ui = { cls: localStorage.getItem("gv_cls") || CFG2.classes[0], tab: "lop", de: "all", sort: "name", filter: "cho", open: null, prevDone: {}, seenSubs: null };
  function toast(msg) {
    const t = h(`<div class="toast">${msg}</div>`);
    document.body.append(t);
    setTimeout(() => t.remove(), 2600);
  }
  var BLANK = { done: null, hints: null, sol: null, chk: null, read: null };
  var IDS = { lop: () => [...E15.map((e) => e.id), ...D.knowledge.map((k) => k.id)], nha: () => [...HE.map((e) => e.id), ...PR.map((p) => p.id)] };
  function clearPatch(area, ids) {
    return { [area === "lop" ? "inclass" : "home"]: Object.fromEntries(ids.map((id) => [id, BLANK])) };
  }
  async function resetMany(list, patchFn, label) {
    let n = 0;
    for (const s of list) {
      try {
        await store.resetStudent(s.id, patchFn(s));
        n++;
      } catch (e) {
        toast("L\u1ED7i: " + escHtml(e.message));
        return;
      }
      if (list.length > 3) toast(`${label}: ${n}/${list.length}`);
    }
    toast(`\u0110\xE3 xo\xE1 ${label.toLowerCase()} \u2713`);
  }
  function manageDialog(s) {
    const one = !!s;
    const list = one ? [s] : clsStudents();
    const who = one ? `h\u1ECDc sinh <b>${escHtml(s.name)}</b> (${escHtml(s.cls)})` : `<b>c\u1EA3 l\u1EDBp ${ui.cls}</b> (${list.length} h\u1ECDc sinh)`;
    const deOpt = E15.map((e) => `<option value="${e.id}">${e.title} (tr\xEAn l\u1EDBp)</option>`).join("") + D.knowledge.map((k) => `<option value="${k.id}">Ki\u1EBFn th\u1EE9c: ${escHtml(k.title)}</option>`).join("") + HE.map((e) => `<option value="${e.id}">${e.title} (\u1EDF nh\xE0)</option>`).join("") + PR.map((p) => `<option value="${p.id}">Luy\u1EC7n d\u1EA1ng: ${escHtml(p.title)}</option>`).join("");
    const dlg = h(`<div class="modal-bg"><div class="card modal"><h2>Xo\xE1 d\u1EEF li\u1EC7u</h2><p>\xC1p d\u1EE5ng cho ${who}. Xo\xE1 r\u1ED3i th\xEC kh\xF4ng kh\xF4i ph\u1EE5c \u0111\u01B0\u1EE3c.</p>
    <div class="field"><label>Xo\xE1 ti\u1EBFn \u0111\u1ED9 m\u1ED9t \u0111\u1EC1 / m\u1ED9t b\xE0i</label><div class="row"><select class="inp" id="mset" style="flex:1;min-width:220px">${deOpt}</select><button class="btn warn sm" id="m1">Xo\xE1 \u0111\u1EC1 n\xE0y</button></div></div>
    <div class="row" style="margin:12px 0"><button class="btn warn" id="mlop">Xo\xE1 to\xE0n b\u1ED9 ti\u1EBFn \u0111\u1ED9 tr\xEAn l\u1EDBp</button><button class="btn warn" id="mnha">Xo\xE1 to\xE0n b\u1ED9 ti\u1EBFn \u0111\u1ED9 \u1EDF nh\xE0</button></div>
    <div class="row"><button class="btn bad" id="mdel">\u{1F5D1} Xo\xE1 h\u1EB3n ${one ? "h\u1ECDc sinh n\xE0y" : "t\u1EA5t c\u1EA3 h\u1ECDc sinh l\u1EDBp " + ui.cls}</button><span class="spacer"></span><button class="btn ghost" id="mx">\u0110\xF3ng</button></div></div></div>`);
    document.body.append(dlg);
    const close = () => dlg.remove();
    dlg.onclick = (e) => {
      if (e.target === dlg) close();
    };
    $("#mx").onclick = close;
    const ask = (msg) => confirm(msg + (one ? ` c\u1EE7a ${s.name}?` : ` c\u1EE7a c\u1EA3 l\u1EDBp ${ui.cls}?`));
    $("#m1").onclick = async () => {
      const id = $("#mset").value;
      const lop = !!(E15.find((e) => e.id === id) || D.knowledge.find((k) => k.id === id));
      if (!ask(`Xo\xE1 ti\u1EBFn \u0111\u1ED9 "${$("#mset").selectedOptions[0].text}"`)) return;
      close();
      await resetMany(list, () => clearPatch(lop ? "lop" : "nha", [id]), "Ti\u1EBFn \u0111\u1ED9 \u0111\u1EC1");
    };
    $("#mlop").onclick = async () => {
      if (!ask("Xo\xE1 to\xE0n b\u1ED9 ti\u1EBFn \u0111\u1ED9 TR\xCAN L\u1EDAP")) return;
      close();
      await resetMany(list, () => clearPatch("lop", IDS.lop()), "Ti\u1EBFn \u0111\u1ED9 tr\xEAn l\u1EDBp");
    };
    $("#mnha").onclick = async () => {
      if (!ask("Xo\xE1 to\xE0n b\u1ED9 ti\u1EBFn \u0111\u1ED9 \u1EDE NH\xC0")) return;
      close();
      await resetMany(list, () => clearPatch("nha", IDS.nha()), "Ti\u1EBFn \u0111\u1ED9 \u1EDF nh\xE0");
    };
    $("#mdel").onclick = async () => {
      if (!confirm(one ? `Xo\xE1 h\u1EB3n h\u1ECDc sinh "${s.name}" kh\u1ECFi danh s\xE1ch?` : `Xo\xE1 h\u1EB3n T\u1EA4T C\u1EA2 ${list.length} h\u1ECDc sinh l\u1EDBp ${ui.cls}?`)) return;
      close();
      let n = 0;
      for (const x of list) {
        try {
          await store.deleteStudent(x.id);
          n++;
        } catch (e) {
          toast("L\u1ED7i: " + escHtml(e.message));
          break;
        }
      }
      toast(`\u0110\xE3 xo\xE1 ${n} h\u1ECDc sinh \u2713`);
    };
  }
  var isOnline = (s) => s.lastSeen && Date.now() - s.lastSeen < ONLINE_MS;
  var clsStudents = () => students.filter((s) => s.cls === ui.cls).sort((a, b) => ui.sort === "name" ? a.name.split(" ").pop().localeCompare(b.name.split(" ").pop(), "vi") || a.name.localeCompare(b.name, "vi") : prog(b) - prog(a));
  function doneOf(s, area, id) {
    return ((s[area] || {})[id] || {}).done || {};
  }
  function cnt(s, area, id) {
    const U = unitsOf(id);
    const d = doneOf(s, area, id);
    return { n: U.filter((u) => d[u.key]).length, t: U.length };
  }
  function prog(s) {
    return ui.tab === "nha" ? [...HE, ...PR].reduce((a, e) => a + cnt(s, "home", e.id).n, 0) : ui.de === "all" ? E15.reduce((a, e) => a + cnt(s, "inclass", e.id).n, 0) : cnt(s, "inclass", ui.de).n;
  }
  function loginView() {
    app.innerHTML = `<div class="login"><div class="hero"><div class="logo">\u{1F468}\u200D\u{1F3EB}</div><h1>Trang gi\xE1o vi\xEAn</h1><div class="muted">\xD4n thi HK1 \u2013 To\xE1n 9</div></div>
    <div class="card" style="max-width:460px;margin:0 auto">
      ${store.kind === "demo" ? `<div class="demo-note">Ch\u1EBF \u0111\u1ED9 th\u1EED: nh\u1EADp m\u1EADt kh\u1EA9u trong <code>js/config.js</code> (m\u1EB7c \u0111\u1ECBnh: <b>giaovien</b>).</div>` : ""}
            <div class="field"><label>M\u1EADt kh\u1EA9u</label><input class="inp" id="pw" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false"><label class="small muted" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="showpw"> Hi\u1EC7n m\u1EADt kh\u1EA9u</label></div>
      <button class="btn big" id="lg" style="width:100%">\u0110\u0103ng nh\u1EADp</button><div id="err" class="small" style="color:var(--bad);margin-top:8px"></div>
    </div><p class="small muted" style="text-align:center"><a href="index.html">\u2190 Trang h\u1ECDc sinh</a></p></div>`;
    const go = async () => {
      const b = $("#lg");
      b.disabled = true;
      b.textContent = "\u0110ang ki\u1EC3m tra\u2026";
      $("#err").textContent = "";
      try {
        await store.teacherSignIn($("#em") ? $("#em").value.trim() : "", $("#pw").value);
      } catch (e) {
        $("#err").textContent = "Kh\xF4ng \u0111\u0103ng nh\u1EADp \u0111\u01B0\u1EE3c: " + e.message;
        b.disabled = false;
        b.textContent = "\u0110\u0103ng nh\u1EADp";
      }
    };
    $("#showpw").onchange = (e) => {
      $("#pw").type = e.target.checked ? "text" : "password";
      $("#pw").focus();
    };
    $("#lg").onclick = go;
    $("#pw").onkeydown = (e) => {
      if (e.key === "Enter") go();
    };
  }
  function frame(inner) {
    return `<div class="topbar"><div class="in">
    <span class="brand">\u{1F468}\u200D\u{1F3EB} Gi\xE1o vi\xEAn <small>\xD4n thi HK1 To\xE1n 9</small></span>
    <span class="chip" title="K\u1EBFt n\u1ED1i">${store.kind === "demo" ? "\u{1F9EA} Ch\u1EBF \u0111\u1ED9 th\u1EED" : "\u{1F7E2} Google Trang t\xEDnh"}</span>
    <span class="spacer"></span>
    ${CFG2.classes.map((c) => `<button class="btn sm ${c === ui.cls ? "" : "ghost"}" data-cls="${c}">${c}</button>`).join("")}
    <button class="btn ghost sm" id="out">\u0110\u0103ng xu\u1EA5t</button></div></div>
  <div class="wrap">
    <div class="tabs">
      <button class="tab ${ui.tab === "lop" ? "on" : ""}" data-tab="lop">\u{1F3EB} Tr\xEAn l\u1EDBp (tr\u1EF1c ti\u1EBFp)</button>
      <button class="tab ${ui.tab === "nha" ? "on" : ""}" data-tab="nha">\u{1F3E0} Ti\u1EBFn \u0111\u1ED9 \u1EDF nh\xE0</button>
      <button class="tab ${ui.tab === "giao" ? "on" : ""}" data-tab="giao">\u{1F4CC} Giao b\xE0i</button></div>
    ${inner}</div>`;
  }
  function bindFrame() {
    $$("[data-cls]").forEach((b) => b.onclick = () => {
      ui.cls = b.dataset.cls;
      localStorage.setItem("gv_cls", ui.cls);
      ui.open = null;
      render();
    });
    $$("[data-tab]").forEach((b) => b.onclick = () => {
      ui.tab = b.dataset.tab;
      ui.open = null;
      render();
    });
    $("#out").onclick = () => store.teacherSignOut();
  }
  function render() {
    const keep = $(".tblwrap") ? $(".tblwrap").scrollLeft : 0;
    if (ui.tab === "lop") viewLop();
    else if (ui.tab === "nha") viewNha();
    else viewGiao();
    if ($(".tblwrap")) $(".tblwrap").scrollLeft = keep;
  }
  function viewLop() {
    const list = clsStudents();
    const onl = list.filter(isOnline).length;
    const de = ui.de;
    let head, rows;
    const today = /* @__PURE__ */ new Date();
    today.setHours(0, 0, 0, 0);
    const doneToday = list.reduce((a, s) => a + E15.reduce((b, e) => b + Object.values(doneOf(s, "inclass", e.id)).filter((t) => t >= today.getTime()).length, 0), 0);
    if (de === "all") {
      head = `<th class="name">H\u1ECDc sinh</th><th>\u0110ang l\xE0m</th><th>Ki\u1EBFn th\u1EE9c</th>${E15.map((e) => `<th>\u0110\u1EC1 ${e.so}</th>`).join("")}<th></th>`;
      rows = list.map((s) => `<tr><td class="name"><span class="dotonl ${isOnline(s) ? "on" : ""}"></span>${escHtml(s.name)}</td>
      <td class="small" style="text-align:left">${escHtml(s.at || "")}<br><span class="muted">${timeAgo(s.lastSeen)}</span></td>
      <td>${D.knowledge.filter((k) => ((s.inclass || {})[k.id] || {}).read).length}/7</td>
      ${E15.map((e) => {
        const c = cnt(s, "inclass", e.id);
        return `<td><span class="cell ${c.n === c.t ? "ok" : ""}" style="width:44px;${c.n && c.n < c.t ? "background:#bfdbfe;color:#1e3a8a" : ""}">${c.n ? c.n + "/" + c.t : ""}</span></td>`;
      }).join("")}
      <td><button class="btn ghost sm" data-man="${s.id}" title="Xo\xE1 ti\u1EBFn \u0111\u1ED9 / xo\xE1 h\u1ECDc sinh">\u{1F5D1}</button></td></tr>`).join("");
    } else {
      const U = unitsOf(de);
      head = `<th class="name">H\u1ECDc sinh</th><th>\u0110ang l\xE0m</th>${U.map((u) => `<th>${u.label}</th>`).join("")}<th>Xong</th><th>G\u1EE3i \xFD \u0111\xE3 xem</th><th></th>`;
      rows = list.map((s) => {
        const d = doneOf(s, "inclass", de);
        const hints = ((s.inclass || {})[de] || {}).hints || {};
        const c = U.filter((u) => d[u.key]).length;
        return `<tr><td class="name"><span class="dotonl ${isOnline(s) ? "on" : ""}"></span>${escHtml(s.name)}</td>
        <td class="small" style="text-align:left">${escHtml(s.at || "")}</td>
        ${U.map((u) => {
          const k = s.id + de + u.key;
          const fl = d[u.key] && ui.prevDone[k] === false;
          ui.prevDone[k] = !!d[u.key];
          return `<td><span class="cell ${d[u.key] ? "ok" : ""} ${fl ? "flash" : ""}" title="${d[u.key] ? "Xong l\xFAc " + clock(d[u.key]) : "Ch\u01B0a"}">${d[u.key] ? "\u2713" : ""}</span></td>`;
        }).join("")}
        <td><b>${c}/${U.length}</b></td><td class="small">${Object.values(hints).reduce((a, b) => a + b, 0) || ""}</td><td><button class="btn ghost sm" data-reset1="${s.id}" title="Xo\xE1 ti\u1EBFn \u0111\u1ED9 \u0111\u1EC1 n\xE0y c\u1EE7a em n\xE0y">\u21BA</button></td></tr>`;
      }).join("");
    }
    let colsum = "";
    if (de !== "all" && list.length) {
      const U = unitsOf(de);
      colsum = `<div class="card" style="margin-top:14px"><h3>T\u1EC9 l\u1EC7 h\u1ECDc sinh ho\xE0n th\xE0nh t\u1EEBng c\xE2u</h3><div class="row">${U.map((u) => {
        const n = list.filter((s) => doneOf(s, "inclass", de)[u.key]).length;
        return `<span class="pill">${u.label}: ${n}/${list.length}</span>`;
      }).join("")}</div></div>`;
    }
    app.innerHTML = frame(`
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));margin-bottom:14px">
      <div class="card stat"><span class="muted small">\u0110ang tr\u1EF1c tuy\u1EBFn</span><b style="color:var(--ok)">${onl}</b><span class="small muted">trong 3 ph\xFAt qua</span></div>
      <div class="card stat"><span class="muted small">H\u1ECDc sinh l\u1EDBp ${ui.cls}</span><b>${list.length}</b><span class="small muted">\u0111\xE3 v\xE0o web</span></div>
      <div class="card stat"><span class="muted small">C\xE2u ho\xE0n th\xE0nh h\xF4m nay</span><b>${doneToday}</b><span class="small muted">c\u1EA3 l\u1EDBp</span></div></div>
    <div class="row" style="margin-bottom:10px">
      <select class="inp" id="de" style="max-width:280px"><option value="all">T\u1ED5ng quan 15 \u0111\u1EC1</option>${E15.map((e) => `<option value="${e.id}" ${e.id === de ? "selected" : ""}>${e.title}</option>`).join("")}</select>
      <select class="inp" id="sort" style="max-width:220px"><option value="name">S\u1EAFp theo t\xEAn</option><option value="prog" ${ui.sort === "prog" ? "selected" : ""}>S\u1EAFp theo ti\u1EBFn \u0111\u1ED9</option></select>
      <span class="spacer"></span>${list.length ? `<button class="btn ghost sm" id="manall">\u{1F9F9} Xo\xE1 d\u1EEF li\u1EC7u l\u1EDBp ${ui.cls}\u2026</button>` : ""}<button class="btn ghost sm" id="csv">\u2B07\uFE0F T\u1EA3i b\u1EA3ng (Excel/CSV)</button></div>
    ${list.length ? `<div class="tblwrap"><table class="t"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="card empty">Ch\u01B0a c\xF3 h\u1ECDc sinh l\u1EDBp ${ui.cls} n\xE0o v\xE0o web.</div>`}
    ${colsum}
    <p class="small muted">B\u1EA3ng t\u1EF1 c\u1EADp nh\u1EADt v\xE0i gi\xE2y sau khi h\u1ECDc sinh b\u1EA5m \u201C\u0110\xE3 ho\xE0n th\xE0nh c\xE2u n\xE0y\u201D. Ch\u1EA5m xanh: \u0111ang tr\u1EF1c tuy\u1EBFn.</p>`);
    bindFrame();
    $("#de").value = de;
    $("#de").onchange = (e) => {
      ui.de = e.target.value;
      render();
    };
    $("#sort").onchange = (e) => {
      ui.sort = e.target.value;
      render();
    };
    $("#csv").onclick = () => exportCSV("lop");
    bindManage();
    $$("[data-reset1]").forEach((b) => b.onclick = async () => {
      const s = students.find((x) => x.id === b.dataset.reset1);
      const e = E15.find((x) => x.id === ui.de);
      if (confirm(`Xo\xE1 ti\u1EBFn \u0111\u1ED9 ${e.title} c\u1EE7a ${s.name}?`)) await resetMany([s], () => clearPatch("lop", [ui.de]), "Ti\u1EBFn \u0111\u1ED9 \u0111\u1EC1");
    });
  }
  function bindManage() {
    $$("[data-man]").forEach((b) => b.onclick = () => manageDialog(students.find((x) => x.id === b.dataset.man)));
    $("#manall") && ($("#manall").onclick = () => manageDialog(null));
  }
  function viewNha() {
    const list = clsStudents();
    const chkOf = (s, id) => Object.values(((s.home || {})[id] || {}).chk || {});
    const head = `<th class="name">H\u1ECDc sinh</th>${PR.map((p, i) => `<th title="${escHtml(p.title)}">D\u1EA1ng ${i + 1}</th>`).join("")}${HE.map((e) => `<th>\u0110\u1EC1 ${e.so}</th>`).join("")}<th title="S\u1ED1 c\xE2u h\u1ECDc sinh t\u1EF1 ch\u1EA5m l\xE0 \u0111\xFAng / s\u1ED1 c\xE2u \u0111\xE3 t\u1EF1 ch\u1EA5m">T\u1EF1 ch\u1EA5m \u0111\xFAng</th><th></th>`;
    const rows = list.map((s) => {
      let dung = 0, tong = 0;
      const cells = [...PR, ...HE].map((e) => {
        const c = cnt(s, "home", e.id);
        const ck = chkOf(s, e.id);
        const d = ck.filter((x) => x === "dung").length;
        dung += d;
        tong += ck.length;
        let tag = "";
        if (ck.length) tag = `<div class="small" style="color:var(--ok);font-weight:700" title="T\u1EF1 ch\u1EA5m \u0111\xFAng">\u2714${d}/${ck.length}</div>`;
        return `<td><span class="cell ${c.n === c.t ? "ok" : ""}" style="width:44px;${c.n && c.n < c.t ? "background:#ddd6fe;color:#4c1d95" : ""}">${c.n ? c.n + "/" + c.t : ""}</span>${tag}</td>`;
      }).join("");
      const tb = tong ? `${dung}/${tong}` : "";
      return `<tr><td class="name"><span class="dotonl ${isOnline(s) ? "on" : ""}"></span>${escHtml(s.name)}<div class="small muted">${escHtml(s.mode === "nha" ? s.at || "" : "")}</div></td>${cells}<td><b>${tb}</b></td><td><button class="btn ghost sm" data-man="${s.id}" title="Xo\xE1 ti\u1EBFn \u0111\u1ED9 / xo\xE1 h\u1ECDc sinh">\u{1F5D1}</button></td></tr>`;
    }).join("");
    app.innerHTML = frame(`<div class="row" style="margin-bottom:10px"><div class="muted">S\u1ED1 c\xE2u \u0111\xE3 l\xE0m (h\u1ECDc sinh t\u1EF1 \u0111\xE1nh d\u1EA5u) v\xE0 s\u1ED1 c\xE2u t\u1EF1 ch\u1EA5m \u0111\xFAng sau khi xem l\u1EDDi gi\u1EA3i. B\xE0i n\u1ED9p nh\u1EADn qua Canvas. D\u1EA1ng 1\u20137: ${PR.map((p, i) => `${i + 1}. ${escHtml(p.title)}`).join(" \xB7 ")}</div>
      <span class="spacer"></span>${list.length ? `<button class="btn ghost sm" id="manall">\u{1F9F9} Xo\xE1 d\u1EEF li\u1EC7u l\u1EDBp ${ui.cls}\u2026</button>` : ""}<button class="btn ghost sm" id="csv">\u2B07\uFE0F T\u1EA3i b\u1EA3ng (Excel/CSV)</button></div>
    ${list.length ? `<div class="tblwrap"><table class="t"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="card empty">Ch\u01B0a c\xF3 h\u1ECDc sinh l\u1EDBp ${ui.cls}.</div>`}`);
    bindFrame();
    bindManage();
    $("#csv").onclick = () => exportCSV("nha");
  }
  function previewSet(id) {
    const set = ALL[id];
    if (!set) return "";
    const isPr = !!PR.find((p) => p.id === id);
    const fig = (f) => f ? `<div class="fig"><img src="img/${f}" alt="H\xECnh minh ho\u1EA1"></div>` : "";
    const extra = (hints, lg, dapso) => hints && hints.length || lg && lg.length || dapso ? `<details class="pv-sol"><summary>G\u1EE3i \xFD & l\u1EDDi gi\u1EA3i</summary>
      ${(hints || []).map((x, i) => `<div class="hint"><b>G\u1EE3i \xFD ${i + 1}:</b> ${md(x)}</div>`).join("")}
      ${lg && lg.length ? `<div class="sol"><b>\u{1F4D7} L\u1EDDi gi\u1EA3i</b>${lg.map((l) => `<div class="line">${md(l)}</div>`).join("")}</div>` : ""}
      ${dapso ? `<div>\u0110\xE1p s\u1ED1: <span class="ans">${md(dapso)}</span></div>` : ""}</details>` : "";
    const qs = isPr ? set.items.map((it) => `<div class="pv-q"><div class="qh"><span class="no">B\xE0i ${escHtml(it.id)}</span></div><div class="stem">${md(it.de)}</div>${fig(it.fig)}${extra(it.hints, it.loigiai, it.dapso)}</div>`) : set.questions.map((q) => `<div class="pv-q"><div class="qh"><span class="no">C\xE2u ${escHtml(q.id)}</span>${q.diem ? `<span class="muted small">(${String(q.diem).replace(".", ",")} \u0111i\u1EC3m)</span>` : ""}</div>
        <div class="stem">${md(q.de)}</div>${fig(q.fig)}${extra(q.hints, q.loigiai, q.dapso)}
        ${(q.parts || []).map((p) => `<div class="part"><b>${escHtml(p.id)})</b> ${md(p.de)}${p.diem ? ` <span class="muted small">(${String(p.diem).replace(".", ",")} \u0111i\u1EC3m)</span>` : ""}${extra(p.hints, p.loigiai, p.dapso)}</div>`).join("")}</div>`);
    const n = unitsOf(id).length;
    return `<div class="row" style="align-items:center"><h2 style="margin:0">${escHtml(isPr ? "Luy\u1EC7n d\u1EA1ng: " + set.title : set.title)}</h2>${set.level ? `<span class="pill">${escHtml(set.level)}</span>` : ""}<span class="spacer"></span><span class="small muted">${n} c\xE2u nh\u1ECF</span>
    <button class="btn ghost sm" id="pvopen">M\u1EDF h\u1EBFt l\u1EDDi gi\u1EA3i</button></div>
    <div class="pv-body">${qs.join("")}</div>`;
  }
  function assignListHtml() {
    return assigns.map((a) => {
      const per = (a.classes || []).map((c) => {
        const tot = students.filter((s) => s.cls === c).length;
        const n = students.filter((s) => s.cls === c && (() => {
          const k = cnt(s, "home", a.setId);
          return k.t && k.n === k.t;
        })()).length;
        return `<span class="pill">${c}: ${n}/${tot} \u0111\xE3 l\xE0m xong</span>`;
      }).join("");
      return `<div class="subitem" style="cursor:default"><div style="flex:1"><b>${escHtml(a.title)}</b><div class="small muted">${a.due ? "H\u1EA1n: " + new Date(a.due).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) + " \xB7 " : ""}giao ${timeAgo(a.createdAt)}${a.note ? " \xB7 " + escHtml(a.note) : ""}</div><div>${per}</div></div>
      <button class="btn ghost sm" data-pv="${a.setId}">Xem \u0111\u1EC1</button><button class="btn ghost sm" data-delA="${a.id}">Thu h\u1ED3i</button></div>`;
    }).join("") || `<div class="empty">Ch\u01B0a giao b\xE0i n\xE0o.</div>`;
  }
  function refreshAssignList() {
    $("#alist").innerHTML = assignListHtml();
    bindAssignList();
  }
  function bindAssignList() {
    $$("[data-delA]").forEach((b) => b.onclick = async () => {
      if (confirm("Thu h\u1ED3i b\xE0i \u0111\xE3 giao?")) await store.deleteAssignment(b.dataset.dela || b.getAttribute("data-delA"));
    });
    $$("[data-pv]").forEach((b) => b.onclick = () => {
      $("#gset").value = b.dataset.pv;
      $("#gset").onchange({ target: $("#gset") });
      $(".preview").scrollIntoView({ behavior: "smooth" });
    });
  }
  function viewGiao() {
    const opts = `<optgroup label="10 \u0111\u1EC1 luy\u1EC7n \u1EDF nh\xE0">${HE.map((e) => `<option value="${e.id}">${e.title} \u2013 ${e.level}</option>`).join("")}</optgroup>
    <optgroup label="Luy\u1EC7n theo d\u1EA1ng">${PR.map((p) => `<option value="${p.id}">${escHtml(p.title)}</option>`).join("")}</optgroup>`;
    const list = assignListHtml();
    ui.gset = ui.gset && ALL[ui.gset] ? ui.gset : HE[0].id;
    app.innerHTML = frame(`<div class="grid giao-grid" style="grid-template-columns:minmax(280px,400px) 1fr;align-items:start"><div>
    <div class="card"><h2>Giao b\xE0i m\u1EDBi</h2>
      <div class="field"><label>L\u1EDBp</label><div class="row">${CFG2.classes.map((c) => `<label class="pill" style="font-size:16px"><input type="checkbox" value="${c}" class="gcls" ${c === ui.cls ? "checked" : ""}> ${c}</label>`).join("")}</div></div>
      <div class="field"><label>B\xE0i</label><select class="inp" id="gset">${opts}</select><div class="small muted" style="margin-top:4px">To\xE0n b\u1ED9 \u0111\u1EC1 \u0111ang ch\u1ECDn (c\xE2u h\u1ECFi, h\xECnh, g\u1EE3i \xFD, l\u1EDDi gi\u1EA3i) hi\u1EC7n \u1EDF khung \u201CXem tr\u01B0\u1EDBc\u201D.</div></div>
      <div class="field"><label>H\u1EA1n ho\xE0n th\xE0nh</label><input class="inp" type="datetime-local" id="gdue"></div>
      <div class="field"><label>L\u1EDDi nh\u1EAFn (kh\xF4ng b\u1EAFt bu\u1ED9c)</label><input class="inp" id="gnote" placeholder="V\xED d\u1EE5: L\xE0m c\xE2u 1 \u0111\u1EBFn c\xE2u 5"></div>
      <button class="btn home" id="gsave">\u{1F4CC} Giao b\xE0i</button></div>
    <div class="card" style="padding:0"><h2 style="padding:16px 18px 0">B\xE0i \u0111\xE3 giao</h2><div id="alist">${list || `<div class="empty">Ch\u01B0a giao b\xE0i n\xE0o.</div>`}</div></div></div>
    <div class="card preview"><div class="small muted" style="font-weight:700;letter-spacing:.04em">XEM TR\u01AF\u1EDAC</div><div id="pv">${previewSet(ui.gset)}</div></div></div>`);
    bindFrame();
    $("#gset").value = ui.gset;
    const bindPv = () => {
      $("#pvopen") && ($("#pvopen").onclick = () => {
        const ds = $$("#pv details");
        const open = !ds.every((d) => d.open);
        ds.forEach((d) => d.open = open);
        $("#pvopen").textContent = open ? "\u1EA8n h\u1EBFt l\u1EDDi gi\u1EA3i" : "M\u1EDF h\u1EBFt l\u1EDDi gi\u1EA3i";
      });
    };
    $("#gset").onchange = (e) => {
      ui.gset = e.target.value;
      $("#pv").innerHTML = previewSet(ui.gset);
      bindPv();
      $(".preview").scrollTop = 0;
    };
    bindPv();
    $("#gsave").onclick = async () => {
      const classes = $$(".gcls").filter((x) => x.checked).map((x) => x.value);
      if (!classes.length) return toast("Ch\u1ECDn \xEDt nh\u1EA5t m\u1ED9t l\u1EDBp");
      const setId = $("#gset").value;
      const due = $("#gdue").value ? new Date($("#gdue").value).getTime() : null;
      const s = ALL[setId];
      await store.createAssignment({ classes, setId, title: PR.find((p) => p.id === setId) ? "Luy\u1EC7n d\u1EA1ng: " + s.title : s.title, due, note: $("#gnote").value.trim() });
      toast("\u0110\xE3 giao b\xE0i \u2713");
    };
    bindAssignList();
  }
  function exportCSV(kind) {
    const list = clsStudents();
    const rows = [];
    if (kind === "lop") {
      rows.push(["H\u1ECD t\xEAn", "L\u1EDBp", "Ki\u1EBFn th\u1EE9c \u0111\xE3 \xF4n", ...E15.map((e) => e.title)]);
      list.forEach((s) => rows.push([s.name, s.cls, D.knowledge.filter((k) => ((s.inclass || {})[k.id] || {}).read).length + "/7", ...E15.map((e) => {
        const c = cnt(s, "inclass", e.id);
        return `${c.n}/${c.t}`;
      })]));
    } else {
      rows.push(["H\u1ECD t\xEAn", "L\u1EDBp", ...PR.map((p) => "D\u1EA1ng: " + p.title), ...HE.flatMap((e) => [e.title + " (\u0111\xE3 l\xE0m)", e.title + " (t\u1EF1 ch\u1EA5m \u0111\xFAng)"])]);
      list.forEach((s) => rows.push([
        s.name,
        s.cls,
        ...PR.map((p) => {
          const c = cnt(s, "home", p.id);
          return `${c.n}/${c.t}`;
        }),
        ...HE.flatMap((e) => {
          const c = cnt(s, "home", e.id);
          const ck = Object.values(((s.home || {})[e.id] || {}).chk || {});
          return [`${c.n}/${c.t}`, ck.length ? `${ck.filter((x) => x === "dung").length}/${ck.length}` : ""];
        })
      ]));
    }
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `tien-do-${kind === "lop" ? "tren-lop" : "o-nha"}-${ui.cls}.csv`;
    a.click();
  }
  (async () => {
    store = await getStore();
    let started = false;
    store.onAuth((u) => {
      if (!u) {
        started = false;
        return loginView();
      }
      if (started) return;
      started = true;
      store.watchStudents(null, (l) => {
        students = l;
        if (ui.tab === "lop" || ui.tab === "nha") render();
      });
      store.watchAssignments((l) => {
        assigns = l;
        if (ui.tab === "giao") {
          if ($("#alist")) refreshAssignList();
          else render();
        }
      });
      setInterval(() => {
        if (ui.tab === "lop") render();
      }, 3e4);
      render();
    });
  })();
})();
