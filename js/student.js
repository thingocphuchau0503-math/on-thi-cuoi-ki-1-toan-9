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
    const save2 = () => {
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
        save2();
      },
      watchStudent(sid, cb) {
        return watch(() => cb(db.students[sid] ? clone(db.students[sid]) : null));
      },
      watchStudents(cls, cb) {
        return watch(() => cb(Object.entries(db.students).filter(([, s]) => !cls || s.cls === cls).map(([id, s]) => ({ id, ...clone(s) }))));
      },
      async deleteStudent(sid) {
        delete db.students[sid];
        save2();
      },
      async resetStudent(sid, patch) {
        if (db.students[sid]) {
          db.students[sid] = deepMerge(db.students[sid], clone(patch));
          save2();
        }
      },
      async createSubmission(meta, images) {
        const id = uid();
        db.submissions[id] = { ...meta, nImages: images.length, createdAt: Date.now(), status: "cho" };
        db.images[id] = images;
        save2();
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
        save2();
      },
      async deleteSubmission(id) {
        delete db.images[id];
        delete db.submissions[id];
        save2();
      },
      async gradeSubmission(id, g) {
        Object.assign(db.submissions[id], g, { status: "da_cham", gradedAt: Date.now() });
        save2();
      },
      watchAssignments(cb) {
        return watch(() => cb(Object.entries(db.assignments).map(([id, a]) => ({ id, ...clone(a) })).sort((a, b) => b.createdAt - a.createdAt)));
      },
      async createAssignment(a) {
        db.assignments[uid()] = { ...a, createdAt: Date.now() };
        save2();
      },
      async deleteAssignment(id) {
        delete db.assignments[id];
        save2();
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
    const me2 = {};
    const meCb = {};
    const pending = {};
    let flushing = false, timer = null;
    const notifyMe = (sid) => (meCb[sid] || []).forEach((f) => f(me2[sid] ? clone(me2[sid]) : null));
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
        me2[sid] = deepMerge(me2[sid] || {}, clone(data));
        notifyMe(sid);
        pending[sid] = deepMerge(pending[sid] || {}, clone(data));
        if (!timer && !flushing) timer = setTimeout(flush, 400);
      },
      watchStudent(sid, cb) {
        (meCb[sid] ||= []).push(cb);
        if (me2[sid]) cb(clone(me2[sid]));
        call("getStudent", { sid }).then((d) => {
          me2[sid] = deepMerge(d || {}, me2[sid] || {});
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
  function slug(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function studentId(cls, name) {
    return `${cls}_${slug(name)}`;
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
  function topicFor(u) {
    const c = u.q.id;
    if (c === "1") return ["k1"];
    if (c === "2") return u.part && u.part.id === "c" ? ["k3"] : ["k2"];
    if (c === "3") return ["k4"];
    if (c === "4") return ["k5"];
    if (c === "5") return ["k6"];
    if (c === "6") return ["k7", "k5"];
    return [];
  }
  function clock(ts) {
    return ts ? new Date(ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
  }

  // src/app/student.js
  var CFG2 = window.APP_CONFIG;
  var D = window.DATA;
  var K = Object.fromEntries(D.knowledge.map((k) => [k.id, k]));
  var E15 = Object.fromEntries(D.exams15.map((e) => [e.id, e]));
  var HE = Object.fromEntries(D.homeExams.map((e) => [e.id, e]));
  var PR = Object.fromEntries(D.practice.map((p) => [p.id, p]));
  var app = $("#app");
  var store;
  var S = null;
  var me = {};
  var assignments = [];
  var ui = { hints: {}, sol: {}, cur: {}, tab: {} };
  var unsub = [];
  function toast(msg) {
    const t = h(`<div class="toast">${msg}</div>`);
    document.body.append(t);
    setTimeout(() => t.remove(), 2600);
  }
  var LV = { "C\u01A1 b\u1EA3n": "l1", "C\u01A1 b\u1EA3n \u2013 Trung b\xECnh": "l2", "Trung b\xECnh": "l2", "Kh\xE1": "l3", "Kh\xE1 \u2013 Gi\u1ECFi": "l4", "N\xE2ng cao": "l5" };
  function save(data) {
    return store.mergeStudent(S.sid, { ...data, lastSeen: Date.now() }).catch((e) => toast("L\u1ED7i l\u01B0u: " + e.message));
  }
  function setOf(id) {
    return E15[id] || HE[id] || PR[id] || null;
  }
  function practiceUnits(p) {
    return p.items.map((it) => ({ key: it.id, label: it.id, q: { id: it.id, de: it.de, fig: it.fig, hints: it.hints, loigiai: it.loigiai, dapso: it.dapso, parts: [] }, part: null, practice: true }));
  }
  function unitsOf(id) {
    return PR[id] ? practiceUnits(PR[id]) : units(setOf(id));
  }
  function doneMap(area, id) {
    return ((me[area] || {})[id] || {}).done || {};
  }
  function progress(area, id) {
    const u = unitsOf(id);
    const d = doneMap(area, id);
    const n = u.filter((x) => d[x.key]).length;
    return { n, total: u.length, pct: Math.round(100 * n / u.length) };
  }
  function renderLogin() {
    const saved = JSON.parse(localStorage.getItem("hs_login") || "{}");
    let cls = saved.cls || "", mode = "";
    app.innerHTML = "";
    const el = h(`<div class="login">
    <div class="hero"><div class="logo">\u{1F4D0}</div><h1>\xD4n thi H\u1ECDc k\xEC I \u2013 To\xE1n 9</h1>
      <div class="muted">Theo ma tr\u1EADn c\u1EE7a S\u1EDF GD&\u0110T TP.HCM \xB7 N\u0103m h\u1ECDc 2026 \u2013 2027</div></div>
    ${store.kind === "demo" ? `<div class="demo-note">\u0110ang ch\u1EA1y <b>ch\u1EBF \u0111\u1ED9 th\u1EED</b>: d\u1EEF li\u1EC7u ch\u1EC9 l\u01B0u tr\xEAn m\xE1y n\xE0y.</div>` : ""}
    <div class="card">
      <div class="label">1. Em h\u1ECDc l\u1EDBp n\xE0o?</div>
      <div class="classbtns">${CFG2.classes.map((c) => `<button data-c="${c}" class="${c === cls ? "on" : ""}">${c}</button>`).join("")}</div>
      <div class="label">2. H\u1ECD v\xE0 t\xEAn c\u1EE7a em</div>
      <input class="inp" id="nm" placeholder="V\xED d\u1EE5: Nguy\u1EC5n V\u0103n An" autocomplete="name" value="${escHtml(saved.name || "")}">
      <div class="small muted" style="margin-top:6px">Nh\u1EADp \u0111\u1EA7y \u0111\u1EE7 h\u1ECD t\xEAn, m\u1ED7i l\u1EA7n v\xE0o \u0111\u1EC1u g\xF5 gi\u1ED1ng nhau \u0111\u1EC3 gi\u1EEF ti\u1EBFn \u0111\u1ED9.</div>
      <div class="label">3. Em l\xE0m b\xE0i \u1EDF \u0111\xE2u?</div>
      <div class="modes">
        <button class="mode lop" data-m="lop"><span class="ic">\u{1F3EB}</span><b>L\xE0m b\xE0i tr\xEAn l\u1EDBp</b>
          <span class="muted">T\u1ED5ng h\u1EE3p ki\u1EBFn th\u1EE9c theo ma tr\u1EADn S\u1EDF v\xE0 15 \u0111\u1EC1 \xF4n t\u1EADp. C\xF3 g\u1EE3i \xFD nh\u1ECF, l\xE0m ra gi\u1EA5y, th\u1EA7y s\u1EEDa tr\u1EF1c ti\u1EBFp.</span></button>
        <button class="mode nha" data-m="nha"><span class="ic">\u{1F3E0}</span><b>L\xE0m b\xE0i \u1EDF nh\xE0</b>
          <span class="muted">Luy\u1EC7n theo d\u1EA1ng v\xE0 10 \u0111\u1EC1 luy\u1EC7n kh\xF3 d\u1EA7n. C\xF3 g\u1EE3i \xFD t\u1EEBng b\u01B0\u1EDBc v\xE0 l\u1EDDi gi\u1EA3i chi ti\u1EBFt.</span></button>
      </div>
      <div style="margin-top:20px;text-align:right"><button class="btn big" id="go" disabled>B\u1EAFt \u0111\u1EA7u \u279C</button></div>
    </div>
    <p class="small muted" style="text-align:center;margin-top:16px">Th\u1EA7y v\xE0o <a href="giaovien.html">trang gi\xE1o vi\xEAn</a></p>
  </div>`);
    app.append(el);
    const upd = () => {
      $("#go").disabled = !(cls && $("#nm").value.trim().length >= 3 && mode);
    };
    $$(".classbtns button", el).forEach((b) => b.onclick = () => {
      cls = b.dataset.c;
      $$(".classbtns button", el).forEach((x) => x.classList.toggle("on", x === b));
      upd();
    });
    $$(".mode", el).forEach((b) => b.onclick = () => {
      mode = b.dataset.m;
      $$(".mode", el).forEach((x) => x.classList.toggle("on", x === b));
      upd();
    });
    $("#nm").oninput = upd;
    $("#go").onclick = async () => {
      const name = $("#nm").value.trim().replace(/\s+/g, " ");
      $("#go").disabled = true;
      $("#go").textContent = "\u0110ang v\xE0o\u2026";
      try {
        await store.ensureStudentAuth();
      } catch (e) {
        alert("Kh\xF4ng k\u1EBFt n\u1ED1i \u0111\u01B0\u1EE3c m\xE1y ch\u1EE7: " + e.message);
        $("#go").disabled = false;
        return;
      }
      S = { cls, name, sid: studentId(cls, name), mode };
      localStorage.setItem("hs_login", JSON.stringify({ cls, name }));
      sessionStorage.setItem("hs_session", JSON.stringify(S));
      await store.mergeStudent(S.sid, { sid: S.sid, cls, name, mode, lastSeen: Date.now(), at: "V\u1EEBa v\xE0o web" });
      start();
    };
    upd();
  }
  function start() {
    unsub.forEach((f) => f());
    unsub.length = 0;
    unsub.push(store.watchStudent(S.sid, (d) => {
      me = d || {};
      softRender();
    }));
    unsub.push(store.watchAssignments((a) => {
      assignments = a.filter((x) => (x.classes || []).includes(S.cls));
      if (S.mode === "nha") softRender();
    }));
    clearInterval(window._hb);
    window._hb = setInterval(() => {
      if (document.visibilityState === "visible") store.mergeStudent(S.sid, { lastSeen: Date.now() }).catch(() => {
      });
    }, 9e4);
    if (!location.hash || location.hash === "#") location.hash = "#/";
    else route();
  }
  function softRender() {
    const r = location.hash.split("/")[1] || "";
    if (r === "") route();
  }
  function topbar() {
    const mode = S.mode === "lop" ? `<span class="chip mode-lop">\u{1F3EB} Tr\xEAn l\u1EDBp</span>` : `<span class="chip mode-nha">\u{1F3E0} \u1EDE nh\xE0</span>`;
    return `<div class="topbar"><div class="in">
    <a class="brand" href="#/" style="text-decoration:none">\u{1F4D0} \xD4n thi HK1 To\xE1n 9</a>${mode}
    <span class="spacer"></span><span class="chip cls">${S.cls}</span><span class="chip">\u{1F464} ${escHtml(S.name)}</span>
    <button class="btn ghost sm" id="swmode">\u0110\u1ED5i sang ${S.mode === "lop" ? "\u1EDF nh\xE0" : "tr\xEAn l\u1EDBp"}</button>
    <button class="btn ghost sm" id="logout">Tho\xE1t</button></div></div>`;
  }
  function bindTop() {
    $("#logout").onclick = () => {
      sessionStorage.removeItem("hs_session");
      unsub.forEach((f) => f());
      S = null;
      location.hash = "";
      renderLogin();
    };
    $("#swmode").onclick = () => {
      S.mode = S.mode === "lop" ? "nha" : "lop";
      sessionStorage.setItem("hs_session", JSON.stringify(S));
      save({ mode: S.mode });
      location.hash = "#/";
      route();
    };
  }
  function route() {
    if (!S) return renderLogin();
    const [, r, id] = location.hash.split("/");
    window.scrollTo(0, 0);
    if (!r) return S.mode === "lop" ? homeLop() : homeNha();
    if (r === "k" && K[id]) return knowledgePage(id);
    if (r === "lam" && setOf(id)) return workPage(id);
    if (r === "nop") return homeNha("nop");
    homeLop();
  }
  function homeLop() {
    const tab = ui.tab.lop || "kt";
    const kCards = D.knowledge.map((k) => {
      const read = ((me.inclass || {})[k.id] || {}).read;
      return `<button class="tile ${read ? "done" : ""}" data-href="#/k/${k.id}">
      <span class="small muted">${escHtml(k.cau)}</span><span class="t">${escHtml(k.title)}</span>
      <span class="meta">${read ? "\u2705 \u0110\xE3 \xF4n xong" : "Ch\u01B0a \xF4n"} \xB7 ${escHtml(k.muc)}</span></button>`;
    }).join("");
    const eCards = D.exams15.map((e) => {
      const p = progress("inclass", e.id);
      return `<button class="tile ${p.n === p.total ? "done" : ""}" data-href="#/lam/${e.id}">
      <span class="t">${e.title}</span><span class="meta">${p.n}/${p.total} c\xE2u \u0111\xE3 ho\xE0n th\xE0nh</span>
      <div class="bar"><i style="width:${p.pct}%"></i></div></button>`;
    }).join("");
    app.innerHTML = topbar() + `<div class="wrap">
    <h1>Ch\xE0o ${escHtml(S.name.split(" ").pop())}! \u{1F44B}</h1>
    <div class="muted">L\xE0m b\xE0i ra gi\u1EA5y, xong c\xE2u n\xE0o b\u1EA5m <b>\u201C\u0110\xE3 ho\xE0n th\xE0nh c\xE2u n\xE0y\u201D</b> \u0111\u1EC3 qua c\xE2u ti\u1EBFp. Th\u1EA7y s\u1EBD s\u1EEDa b\xE0i tr\u1EF1c ti\u1EBFp tr\xEAn l\u1EDBp.</div>
    <div class="tabs"><button class="tab ${tab === "kt" ? "on" : ""}" data-t="kt">\u{1F4D8} T\u1ED5ng h\u1EE3p ki\u1EBFn th\u1EE9c</button>
      <button class="tab ${tab === "de" ? "on" : ""}" data-t="de">\u{1F4DD} 15 \u0111\u1EC1 \xF4n t\u1EADp</button></div>
    ${tab === "kt" ? `<div class="grid g3">${kCards}</div><p class="small muted">N\u1ED9i dung l\u1EA5y t\u1EEB S\u1ED5 tay gi\u1EA3i to\xE1n To\xE1n 9 (K\u1EBFt n\u1ED1i tri th\u1EE9c), s\u1EAFp x\u1EBFp theo c\u1EA5u tr\xFAc \u0111\u1EC1 c\u1EE7a S\u1EDF.</p>` : `<div class="grid g5">${eCards}</div>`}
  </div>`;
    bindTop();
    bindTiles();
    $$(".tab").forEach((b) => b.onclick = () => {
      ui.tab.lop = b.dataset.t;
      homeLop();
    });
  }
  function bindTiles() {
    $$("[data-href]").forEach((b) => b.onclick = () => {
      location.hash = b.dataset.href;
    });
  }
  function knowledgeBody(k, compact) {
    return `${k.noidung.map((s) => `<div class="k-sec"><h3>${md(s.h)}</h3><ul>${s.items.map((i) => `<li>${md(i)}</li>`).join("")}</ul></div>`).join("")}
   ${compact ? "" : `<h3>V\xED d\u1EE5 m\u1EABu</h3>${k.vidu.map((v) => `<div class="example"><div><b>V\xED d\u1EE5.</b> ${md(v.de)}</div>${v.lg.map((l) => `<div>${md(l)}</div>`).join("")}</div>`).join("")}
   <h3>\u26A0\uFE0F Nh\u1EEFng l\u1ED7i hay m\u1EA5t \u0111i\u1EC3m</h3><ul class="errs">${k.loi.map((l) => `<li>${md(l)}</li>`).join("")}</ul>`}`;
  }
  function knowledgePage(id) {
    const k = K[id];
    const read = ((me.inclass || {})[id] || {}).read;
    app.innerHTML = topbar() + `<div class="wrap"><button class="backlink" onclick="history.back()">\u2190 Quay l\u1EA1i</button>
    <div class="card"><div class="small muted">${escHtml(k.cau)} \xB7 ${escHtml(k.muc)}</div><h1>${escHtml(k.title)}</h1>
    <div class="small muted">Ngu\u1ED3n: ${escHtml(k.nguon)}</div>${knowledgeBody(k)}
    <div class="actions"><button class="btn ok big" id="rd">${read ? "\u2705 \u0110\xE3 \xF4n xong" : "Em \u0111\xE3 \xF4n xong ph\u1EA7n n\xE0y"}</button></div></div></div>`;
    bindTop();
    if (S.mode === "lop") save({ at: "\xD4n: " + k.title });
    $("#rd").onclick = async () => {
      if (S.mode === "lop") await save({ inclass: { [id]: { read: Date.now() } } });
      toast("T\u1ED1t l\u1EAFm!");
      history.back();
    };
  }
  function workPage(id) {
    const set = setOf(id);
    const isPr = !!PR[id];
    const isLop = !!E15[id];
    const area = isLop ? "inclass" : "home";
    const U = unitsOf(id);
    const done = doneMap(area, id);
    const firstOpen = U.findIndex((u2) => !done[u2.key]);
    let curKey = ui.cur[id];
    if (!curKey || !U.find((u2) => u2.key === curKey)) curKey = (U[firstOpen] || U[U.length - 1]).key;
    if (isLop && firstOpen === -1 && !ui.cur[id + "_review"]) return finishLop(id);
    ui.cur[id] = curKey;
    const idx = U.findIndex((u2) => u2.key === curKey);
    const u = U[idx];
    const canGo = (i) => !isLop || done[U[i].key] || i === firstOpen || i <= firstOpen;
    const hk = id + "|" + u.key;
    const nh = ui.hints[hk] || 0;
    const hints = u.part ? u.part.hints : u.q.hints;
    const lg = u.part ? u.part.loigiai : u.q.loigiai;
    const dapso = u.part ? u.part.dapso : u.q.dapso;
    const solLocked = !isLop && !done[u.key];
    const solShown = ui.sol[hk];
    const chk = (((me.home || {})[id] || {}).chk || {})[u.key];
    const q = u.q;
    const partsHtml = q.parts && q.parts.length ? q.parts.map((p) => p === u.part ? `<div class="part"><b>${p.id})</b> ${md(p.de)}${p.diem ? ` <span class="muted small">(${String(p.diem).replace(".", ",")} \u0111i\u1EC3m)</span>` : ""}</div>` : `<div class="part other">${p.id}) ${md(p.de)}</div>`).join("") : "";
    const fig = q.fig ? `<div class="fig"><img src="img/${q.fig}" alt="H\xECnh minh ho\u1EA1"><div class="cap">H\xECnh minh ho\u1EA1</div></div>` : "";
    const title = isPr ? set.title : set.title;
    const qlabel = isPr ? `B\xE0i ${u.key}` : `C\xE2u ${q.id}${u.part ? u.part.id : ""}`;
    const formulas = topicFor(u).filter((t) => K[t]).map((t) => `<details class="formula"><summary>\u{1F4D8} ${escHtml(K[t].title)}</summary>${knowledgeBody(K[t], true)}</details>`).join("");
    const practiceTopic = isPr ? [`<details class="formula" open><summary>\u{1F4D8} ${escHtml(K[set.kid].title)}</summary>${knowledgeBody(K[set.kid], true)}</details>`] : [];
    app.innerHTML = topbar() + `<div class="wrap">
    <div class="row"><button class="backlink" id="back">\u2190 Danh s\xE1ch</button><span class="spacer"></span>
      <b style="font-size:20px">${escHtml(title)}</b>${set.level ? `<span class="lvl ${LV[set.level] || "l2"}">${set.level}</span>` : ""}</div>
    <div class="qnav" style="margin-top:8px">${U.map((x, i) => `<button class="qn ${x.key === curKey ? "cur" : ""} ${done[x.key] ? "done" : ""} ${canGo(i) ? "" : "lock"}" data-k="${x.key}" ${canGo(i) ? "" : "disabled"}>${x.label}</button>`).join("")}
      <span class="spacer"></span><span class="small muted">${Object.keys(done).filter((k) => U.find((x) => x.key === k)).length}/${U.length} ${isLop ? "c\xE2u \u0111\xE3 ho\xE0n th\xE0nh" : "c\xE2u \u0111\xE3 l\xE0m"}</span></div>
    <div class="work">
      <div>
        <div class="qcard">
          <div class="qh"><span class="no">${qlabel}</span>${q.diem ? `<span class="muted small">(${String(q.diem).replace(".", ",")} \u0111i\u1EC3m)</span>` : ""}${done[u.key] ? `<span class="status da_cham">\u2713 ${isLop ? "\u0110\xE3 ho\xE0n th\xE0nh" : "\u0110\xE3 l\xE0m"} ${clock(done[u.key])}</span>` : ""}</div>
          <div class="stem">${md(q.de)}</div>${fig}${partsHtml}
          ${!isLop && solShown && !solLocked ? `<div class="sol"><b>\u{1F4D7} L\u1EDDi gi\u1EA3i chi ti\u1EBFt</b>${lg.map((l) => `<div class="line">${md(l)}</div>`).join("")}${dapso ? `<div style="margin-top:6px">\u0110\xE1p s\u1ED1: <span class="ans">${md(dapso)}</span></div>` : ""}
             <div class="selfchk"><span class="muted small" style="align-self:center">So v\u1EDBi b\xE0i c\u1EE7a em:</span>
               <button class="btn sm ${chk === "dung" ? "ok" : "ghost"}" data-chk="dung">\u2714 Em l\xE0m \u0111\xFAng</button>
               <button class="btn sm ${chk === "sai" ? "warn" : "ghost"}" data-chk="sai">\u2717 Em l\xE0m ch\u01B0a \u0111\xFAng</button></div></div>` : ""}
          <div class="actions">
            ${idx > 0 ? `<button class="btn ghost" id="prev">\u2190 C\xE2u tr\u01B0\u1EDBc</button>` : ""}
            ${isLop ? done[u.key] ? `<button class="btn" id="next">${idx < U.length - 1 ? "C\xE2u ti\u1EBFp theo \u2192" : "Xem k\u1EBFt qu\u1EA3"}</button>` : `<button class="btn ok big" id="donebtn">\u2713 \u0110\xE3 ho\xE0n th\xE0nh c\xE2u n\xE0y</button>` : `${done[u.key] ? "" : `<button class="btn ok" id="donebtn">\u2713 Em \u0111\xE3 l\xE0m xong c\xE2u n\xE0y</button>`}
                       ${idx < U.length - 1 ? `<button class="btn ghost" id="next">C\xE2u ti\u1EBFp \u2192</button>` : ""}`}
          </div>
        </div>
      </div>
      <aside class="side" id="side"><button class="btn ghost sm drawer-close" id="closeDrawer">\u2715 \u0110\xF3ng</button>
        <div class="panel"><h3>\u{1F4A1} G\u1EE3i \xFD ${hints.length ? `<span class="muted small">(${nh}/${hints.length})</span>` : ""}</h3>
          ${hints.length ? hints.slice(0, nh).map((x, i) => `<div class="hint"><b>G\u1EE3i \xFD ${i + 1}:</b> ${md(x)}</div>`).join("") : `<div class="muted small">C\xE2u n\xE0y kh\xF4ng c\xF3 g\u1EE3i \xFD.</div>`}
          ${nh < hints.length ? `<button class="btn warn sm" id="morehint">${nh ? "Xem g\u1EE3i \xFD ti\u1EBFp theo" : "Xem g\u1EE3i \xFD"}</button>` : hints.length ? `<div class="small muted">\u0110\xE3 h\u1EBFt g\u1EE3i \xFD. ${isLop ? "C\u1ED1 g\u1EAFng l\xEAn, ho\u1EB7c gi\u01A1 tay h\u1ECFi th\u1EA7y nh\xE9!" : ""}</div>` : ""}
        </div>
        ${!isLop ? `<div class="panel"><h3>\u{1F4D7} L\u1EDDi gi\u1EA3i chi ti\u1EBFt</h3>
          ${solLocked ? `<div class="lock-note">\u{1F512} L\xE0m ra gi\u1EA5y xong, b\u1EA5m \u201CEm \u0111\xE3 l\xE0m xong c\xE2u n\xE0y\u201D r\u1ED3i m\u1EDBi xem l\u1EDDi gi\u1EA3i nh\xE9.</div>` : `<button class="btn home sm" id="solbtn">${solShown ? "\u1EA8n l\u1EDDi gi\u1EA3i" : "Xem l\u1EDDi gi\u1EA3i chi ti\u1EBFt"}</button>`}</div>` : ""}
        <div class="panel"><h3>\u{1F4D0} C\xF4ng th\u1EE9c li\xEAn quan</h3>${isPr ? practiceTopic.join("") : formulas}</div>
      </aside>
    </div>
    <button class="btn drawer-btn" id="drawer">\u{1F4A1} G\u1EE3i \xFD & c\xF4ng th\u1EE9c</button>
  </div>`;
    bindTop();
    $("#back").onclick = () => {
      location.hash = "#/";
    };
    $$(".qn").forEach((b) => b.onclick = () => {
      ui.cur[id] = b.dataset.k;
      workPage(id);
      window.scrollTo(0, 0);
    });
    const go = (d) => {
      ui.cur[id] = U[idx + d].key;
      workPage(id);
      window.scrollTo(0, 0);
    };
    $("#prev") && ($("#prev").onclick = () => go(-1));
    $("#next") && ($("#next").onclick = () => {
      if (idx < U.length - 1) go(1);
      else {
        ui.cur[id + "_review"] = false;
        ui.cur[id] = null;
        workPage(id);
      }
    });
    $("#morehint") && ($("#morehint").onclick = () => {
      ui.hints[hk] = nh + 1;
      workPage(id);
      $("#side").classList.add("open");
      if (!isLop) save({ home: { [id]: { hints: { [u.key]: nh + 1 } } } });
      else save({ inclass: { [id]: { hints: { [u.key]: nh + 1 } } } });
    });
    $("#solbtn") && ($("#solbtn").onclick = () => {
      ui.sol[hk] = !solShown;
      if (!solShown) save({ home: { [id]: { sol: { [u.key]: Date.now() } } } });
      workPage(id);
      if (!solShown) $(".sol")?.scrollIntoView({ behavior: "smooth" });
    });
    $$("[data-chk]").forEach((b) => b.onclick = () => {
      save({ home: { [id]: { chk: { [u.key]: b.dataset.chk } } } });
      me.home = me.home || {};
      me.home[id] = me.home[id] || {};
      (me.home[id].chk ||= {})[u.key] = b.dataset.chk;
      workPage(id);
    });
    $("#drawer").onclick = () => $("#side").classList.toggle("open");
    $("#closeDrawer").onclick = () => $("#side").classList.remove("open");
    $("#donebtn") && ($("#donebtn").onclick = async () => {
      const ts = Date.now();
      const nextU = U.slice(idx + 1).find((x) => !done[x.key]) || U.find((x) => !done[x.key] && x.key !== u.key);
      const where = `${set.title} \u2013 ${isPr ? "B\xE0i" : "C\xE2u"} ${nextU ? nextU.label : "(xong)"}`;
      me[area] = me[area] || {};
      me[area][id] = me[area][id] || {};
      (me[area][id].done ||= {})[u.key] = ts;
      save({ [area]: { [id]: { done: { [u.key]: ts } } }, at: where });
      if (isLop) {
        ui.cur[id] = nextU ? nextU.key : null;
        toast("\u0110\xE3 ghi nh\u1EADn \u2713");
      }
      workPage(id);
      window.scrollTo(0, 0);
    });
    const at = `${set.title} \u2013 ${isPr ? "B\xE0i" : "C\xE2u"} ${u.label}`;
    if (ui.lastAt !== at) {
      ui.lastAt = at;
      save({ at });
    }
  }
  function finishLop(id) {
    const e = E15[id];
    const n = D.exams15.findIndex((x) => x.id === id);
    const nx = D.exams15[n + 1];
    app.innerHTML = topbar() + `<div class="wrap"><div class="done-banner"><div class="big">\u{1F389}</div>
    <h1>Em \u0111\xE3 ho\xE0n th\xE0nh ${e.title}!</h1><p>Gi\u01A1 tay \u0111\u1EC3 th\u1EA7y ki\u1EC3m tra b\xE0i l\xE0m tr\xEAn gi\u1EA5y c\u1EE7a em nh\xE9.</p>
    <div class="actions" style="justify-content:center">
      <button class="btn ghost" id="review">Xem l\u1EA1i c\xE1c c\xE2u</button>
      ${nx ? `<button class="btn big" id="nx">\u{1F680} Th\u1EED th\xE1ch th\xEAm: ${nx.title}</button>` : ""}
      <button class="btn ghost" id="home">V\u1EC1 danh s\xE1ch \u0111\u1EC1</button></div></div></div>`;
    bindTop();
    save({ at: `Ho\xE0n th\xE0nh ${e.title}` });
    $("#review").onclick = () => {
      ui.cur[id + "_review"] = true;
      ui.cur[id] = units(e)[0].key;
      workPage(id);
    };
    $("#home").onclick = () => {
      location.hash = "#/";
    };
    $("#nx") && ($("#nx").onclick = () => {
      location.hash = "#/lam/" + nx.id;
    });
  }
  function homeNha(forceTab) {
    const tab = forceTab || ui.tab.nha || "giao";
    const tile = (id, extra = "") => {
      const s = setOf(id);
      const p = progress("home", id);
      const ck = Object.values(((me.home || {})[id] || {}).chk || {});
      const dung = ck.filter((x) => x === "dung").length;
      return `<button class="tile ${p.n === p.total ? "done" : ""}" data-href="#/lam/${id}">
      ${s.level ? `<span class="lvl ${LV[s.level] || "l2"}">${s.level}</span>` : ""}
      <span class="t">${escHtml(PR[id] ? s.title : s.title)}</span>
      <span class="meta">${p.n}/${p.total} c\xE2u \u0111\xE3 l\xE0m${ck.length ? ` \xB7 t\u1EF1 ch\u1EA5m \u0111\xFAng <b>${dung}/${ck.length}</b>` : ""}</span>
      <div class="bar"><i style="width:${p.pct}%"></i></div>${extra}</button>`;
    };
    let body = "";
    if (tab === "giao") {
      body = assignments.length ? `<div class="grid g3">${assignments.map((a) => tile(a.setId, `<span class="small">${a.due ? "\u23F0 H\u1EA1n ho\xE0n th\xE0nh: " + new Date(a.due).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : ""}${a.note ? "<br>\u{1F4DD} " + escHtml(a.note) : ""}</span>`)).join("")}</div>` : `<div class="card empty">Ch\u01B0a c\xF3 b\xE0i \u0111\u01B0\u1EE3c giao. Em c\xF3 th\u1EC3 t\u1EF1 luy\u1EC7n \u1EDF m\u1EE5c \u201CLuy\u1EC7n theo d\u1EA1ng\u201D ho\u1EB7c \u201C10 \u0111\u1EC1 luy\u1EC7n\u201D.</div>`;
    } else if (tab === "dang") {
      body = `<div class="grid g3">${D.practice.map((p) => tile(p.id)).join("")}</div>`;
    } else if (tab === "de") {
      body = `<p class="muted">10 \u0111\u1EC1 m\u1EDBi b\xE1m ma tr\u1EADn c\u1EE7a S\u1EDF, kh\xE1c 15 \u0111\u1EC1 l\xE0m tr\xEAn l\u1EDBp, kh\xF3 d\u1EA7n t\u1EEB \u0110\u1EC1 1 \u0111\u1EBFn \u0110\u1EC1 10.</p><div class="grid g5">${D.homeExams.map((e) => tile(e.id)).join("")}</div>`;
    }
    app.innerHTML = topbar() + `<div class="wrap"><h1>Luy\u1EC7n t\u1EADp \u1EDF nh\xE0 \u{1F3E0}</h1>
    <div class="muted">L\xE0m b\xE0i ra gi\u1EA5y, xem g\u1EE3i \xFD khi c\u1EA7n, l\xE0m xong th\xEC xem l\u1EDDi gi\u1EA3i chi ti\u1EBFt v\xE0 t\u1EF1 ch\u1EA5m. B\xE0i n\u1ED9p cho th\u1EA7y qua Canvas theo h\u01B0\u1EDBng d\u1EABn c\u1EE7a th\u1EA7y.</div>
    <div class="tabs">
      <button class="tab ${tab === "giao" ? "on" : ""}" data-t="giao">\u{1F4CC} B\xE0i \u0111\u01B0\u1EE3c giao ${assignments.length ? `<span class="badge">${assignments.length}</span>` : ""}</button>
      <button class="tab ${tab === "dang" ? "on" : ""}" data-t="dang">\u{1F9E9} Luy\u1EC7n theo d\u1EA1ng</button>
      <button class="tab ${tab === "de" ? "on" : ""}" data-t="de">\u{1F4DD} 10 \u0111\u1EC1 luy\u1EC7n</button></div>
    ${body}</div>`;
    bindTop();
    bindTiles();
    $$(".tab").forEach((b) => b.onclick = () => {
      ui.tab.nha = b.dataset.t;
      if (location.hash !== "#/") location.hash = "#/";
      homeNha();
    });
  }
  (async () => {
    store = await getStore();
    const sess = JSON.parse(sessionStorage.getItem("hs_session") || "null");
    window.addEventListener("hashchange", route);
    if (sess) {
      try {
        await store.ensureStudentAuth();
        S = sess;
        start();
        return;
      } catch {
      }
    }
    renderLogin();
  })();
})();
