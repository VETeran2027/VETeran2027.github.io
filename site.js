/* VETeran site behavior. Content lives in content.js; you shouldn't need to edit this file. */
(function () {
  var SITE = window.SITE || {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function initials(name) {
    var parts = String(name).trim().split(/\s+/);
    return ((parts[0] || "")[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "");
  }

  /* ---------- Team-only navbar items: "Edit site" tab + "Useful Links" ----------
     Shown only in browsers signed in to the editor. To change the links, edit USEFUL_LINKS. */
  var USEFUL_LINKS = [
    { label: "CS 491 Website", url: "https://www.cs.bilkent.edu.tr/~cs4912/current/CS491.html" },
    { label: "Meeting Reservation", url: "https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ1GCeICQpRWF_TSPnZbmmwFkVdMJyXfSsQDAwzBQwvKDe1kcq5Kdpo0UzMiKIofhLspgL1BCMVQ" }
  ];
  var linkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>';

  function showTeamNav() {
    var tabs = document.querySelector(".tabs");
    if (!tabs) return;
    if (!tabs.querySelector('a[href="admin.html"]')) {
      var edit = document.createElement("li");
      edit.className = "team-only";
      edit.innerHTML = '<a href="admin.html">Edit site</a>';
      tabs.appendChild(edit);
    }
    if (!tabs.querySelector(".useful")) {
      var li = document.createElement("li");
      li.className = "useful team-only";
      li.innerHTML =
        '<button type="button" class="useful-toggle" aria-expanded="false" aria-label="Useful links">' + linkIcon + '<span>Links</span></button>' +
        '<span class="useful-label">Useful Links:</span>' +
        '<span class="useful-links">' + USEFUL_LINKS.map(function (l) {
          return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + '</a>';
        }).join("") + '</span>';
      tabs.appendChild(li);
      var btn = li.querySelector(".useful-toggle");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = li.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("click", function (e) {
        if (!li.contains(e.target)) { li.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { li.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
      });
    }
    document.body.classList.add("is-editor");
  }
  function hideTeamNav() {
    document.querySelectorAll(".tabs .useful").forEach(function (el) { el.remove(); });
    document.querySelectorAll(".tabs .team-only").forEach(function (el) { el.remove(); });
    if (!document.querySelector('.tabs a[href="admin.html"]')) document.body.classList.remove("is-editor");
  }
  window.veteranTeamNav = { show: showTeamNav, hide: hideTeamNav };

  (function teamNav() {
    var signedIn = false;
    try {
      signedIn = !!(window.localStorage.getItem("veteran-admin-token") || window.sessionStorage.getItem("veteran-admin-token"));
    } catch (e) {}
    if (signedIn) showTeamNav();
  })();

  /* ---------- Team ---------- */
  (function team() {
    var box = document.getElementById("team-grid");
    if (!box) return;
    var role = SITE.teamRole || "";
    box.innerHTML = (SITE.team || []).map(function (m) {
      var img = m.photo ? '<img src="' + esc(m.photo) + '" alt="' + esc(m.name) + '" onerror="this.remove()">' : "";
      var log = m.logbook
        ? '<a class="logbook" href="' + esc(m.logbook) + '" target="_blank" rel="noopener noreferrer">Logbook</a>'
        : '<span class="logbook off" title="Logbook link not added yet">Logbook</span>';
      return '<div class="member">' +
        '<div class="avatar">' + esc(initials(m.name)) + img + '</div>' +
        '<div class="name">' + esc(m.name) + '</div>' +
        (role ? '<div class="role">' + esc(role) + '</div>' : "") +
        log + '</div>';
    }).join("");
  })();

  /* ---------- Gallery ---------- */
  (function gallery() {
    var root = document.getElementById("gallery");
    if (!root) return;
    var items = SITE.gallery || [];
    if (!items.length) { root.innerHTML = '<p class="caption">Photos coming soon.</p>'; return; }
    var i = 0;
    root.innerHTML =
      '<div class="frame"><img id="g-img" alt=""></div>' +
      '<div class="caption" id="g-cap"></div>' +
      '<div class="photo-date" id="g-date"></div>' +
      '<div class="gallery-controls">' +
        '<button class="btn" id="g-prev" type="button">Back</button>' +
        '<span class="counter" id="g-count"></span>' +
        '<button class="btn" id="g-next" type="button">Forward</button>' +
      '</div>';
    var img = document.getElementById("g-img"), cap = document.getElementById("g-cap"), cnt = document.getElementById("g-count"), dateEl = document.getElementById("g-date");
    // Upload date: the item's "date" field, or the date at the start of the file name (assets/gallery/2026-10-21-...).
    function photoDate(it) {
      var d = it.date != null ? it.date : ((String(it.src).split("/").pop().match(/^(\d{4}-\d{2}-\d{2})-/) || [])[1] || "");
      var m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return "";
      return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    }
    function show(n) {
      i = (n + items.length) % items.length;
      img.classList.add("fading");
      setTimeout(function () {
        img.src = items[i].src;
        img.alt = items[i].caption || ("Gallery photo " + (i + 1));
        cap.textContent = items[i].caption || "";
        var when = photoDate(items[i]);
        dateEl.textContent = when;
        cnt.textContent = (i + 1) + " / " + items.length;
        img.classList.remove("fading");
      }, 150);
    }
    document.getElementById("g-prev").onclick = function () { show(i - 1); };
    document.getElementById("g-next").onclick = function () { show(i + 1); };
    var sx = null;
    root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1);
      sx = null;
    });
    // Preload so clicking through is instant
    items.forEach(function (it) { var p = new Image(); p.src = it.src; });
    show(0);
  })();

  /* ---------- Contact ---------- */
  (function contact() {
    var box = document.getElementById("contact-list");
    if (!box) return;
    var c = SITE.contact || {};
    var icons = {
      email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
      address: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
      github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z"/></svg>'
    };
    var rows = [
      ["email", "Email", c.email ? '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : ""],
      ["address", "Address", c.address ? '<span>' + esc(c.address) + '</span>' : ""],
      ["github", "GitHub", c.github ? '<a href="' + esc(c.github) + '" target="_blank" rel="noopener">' + esc(c.github.replace(/^https?:\/\//, "")) + '</a>' : ""]
    ];
    box.innerHTML = rows.filter(function (r) { return r[2]; }).map(function (r) {
      return '<div class="contact-row"><div class="ico">' + icons[r[0]] + '</div><div><strong>' + r[1] + '</strong>' + r[2] + '</div></div>';
    }).join("");
  })();

  /* ---------- Documents ---------- */
  (function documents() {
    var root = document.getElementById("courses");
    if (!root) return;
    var fileIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';
    var linkIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>';
    var clockIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    function isPdf(link) { return /\.pdf(\?|#|$)/i.test(link) && !/^https?:/i.test(link); }

    root.innerHTML = (SITE.documents || []).map(function (course, ci) {
      var items = (course.items || []).map(function (d, di) {
        if (!d.link) {
          return '<li><div class="doc off"><span class="ico">' + clockIco + '</span><span class="t">' + esc(d.title) + '</span><span class="hint">Coming soon</span></div></li>';
        }
        if (isPdf(d.link)) {
          return '<li><button class="doc" type="button" aria-expanded="false" data-course="' + ci + '" data-src="' + esc(d.link) + '" data-title="' + esc(d.title) + '">' +
            '<span class="ico">' + fileIco + '</span><span class="t">' + esc(d.title) + '</span><span class="hint">View PDF</span></button></li>';
        }
        return '<li><a class="doc" href="' + esc(d.link) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="ico">' + linkIco + '</span><span class="t">' + esc(d.title) + '</span><span class="hint">Open ↗</span></a></li>';
      }).join("");
      return '<section class="course"><h2>' + esc(course.course) + '</h2><ul class="doc-list">' + items + '</ul><div class="viewer" id="viewer-' + ci + '" hidden></div></section>';
    }).join("") || '<p class="page-sub">No documents yet.</p>';

    root.addEventListener("click", function (e) {
      var btn = e.target.closest("button.doc");
      if (btn) {
        var ci = btn.getAttribute("data-course"), viewer = document.getElementById("viewer-" + ci);
        var open = btn.getAttribute("aria-expanded") === "true";
        root.querySelectorAll('button.doc[data-course="' + ci + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        if (open) { viewer.hidden = true; viewer.innerHTML = ""; return; }
        btn.setAttribute("aria-expanded", "true");
        var src = btn.getAttribute("data-src");
        viewer.innerHTML =
          '<div class="viewer-bar"><span><b>' + esc(btn.getAttribute("data-title")) + '</b></span>' +
          '<span><a href="' + esc(src) + '" target="_blank" rel="noopener">Open in new tab ↗</a> &nbsp; <button type="button" class="close-viewer">Close ✕</button></span></div>' +
          '<iframe src="' + esc(src) + '" title="' + esc(btn.getAttribute("data-title")) + '">' +
          'This browser can\'t show PDFs inline. <a href="' + esc(src) + '">Download the PDF</a>.</iframe>';
        viewer.hidden = false;
        viewer.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      var close = e.target.closest(".close-viewer");
      if (close) {
        var v = close.closest(".viewer");
        v.hidden = true; v.innerHTML = "";
        root.querySelectorAll("button.doc").forEach(function (b) {
          if ("viewer-" + b.getAttribute("data-course") === v.id) b.setAttribute("aria-expanded", "false");
        });
      }
    });
  })();
  /* ---------- Peeking animals (decoration only) ----------
     Small animals hide behind the top edge of cards and pop up when the card scrolls into view;
     hovering the card makes them pop all the way up. Not used on the Edit page. */
  (function peekers() {
    if (document.querySelector(".admin-wrap")) return;
    var A = {
      cat: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M27 44 33 9 57 30Z" fill="#E07B2E"/><path d="M93 44 87 9 63 30Z" fill="#E07B2E"/><path d="M33 36 36 18 48 30Z" fill="#F4B79A"/><path d="M87 36 84 18 72 30Z" fill="#F4B79A"/><ellipse cx="60" cy="56" rx="37" ry="32" fill="#E07B2E"/><path d="M60 25v10M52 26l2 8M68 26l-2 8" stroke="#A9501A" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="60" cy="72" rx="17" ry="12" fill="#FBEBDD"/><g class="eyes"><ellipse cx="46" cy="55" rx="4.2" ry="5.4" fill="#1E1712"/><ellipse cx="74" cy="55" rx="4.2" ry="5.4" fill="#1E1712"/><circle cx="47.4" cy="53.2" r="1.4" fill="#fff"/><circle cx="75.4" cy="53.2" r="1.4" fill="#fff"/></g><path d="M56 65h8l-4 4.2z" fill="#D9746A"/><path d="M60 69c0 3-3 4.5-5.5 3.2M60 69c0 3 3 4.5 5.5 3.2" stroke="#1E1712" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M40 66 22 63M40 70 23 72M80 66 98 63M80 70 97 72" stroke="#1E1712" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="38" cy="87" rx="13" ry="8" fill="#E8873B"/><ellipse cx="82" cy="87" rx="13" ry="8" fill="#E8873B"/><path d="M34 83v5M40 83v5M78 83v5M84 83v5" stroke="#A9501A" stroke-width="1.4" stroke-linecap="round"/></svg>',
      dog: '<svg viewBox="0 0 120 90" aria-hidden="true"><ellipse cx="60" cy="54" rx="33" ry="34" fill="#C8894E"/><ellipse cx="29" cy="45" rx="11" ry="23" transform="rotate(22 29 45)" fill="#6B4226"/><ellipse cx="91" cy="45" rx="11" ry="23" transform="rotate(-22 91 45)" fill="#6B4226"/><ellipse cx="73" cy="50" rx="10" ry="11" fill="#6B4226"/><ellipse cx="60" cy="70" rx="17" ry="13" fill="#F3E3CC"/><g class="eyes"><circle cx="47" cy="51" r="4.4" fill="#1E1712"/><circle cx="73" cy="51" r="4.4" fill="#1E1712"/><circle cx="48.3" cy="49.6" r="1.4" fill="#fff"/><circle cx="74.3" cy="49.6" r="1.4" fill="#fff"/></g><ellipse cx="60" cy="63" rx="6.5" ry="4.6" fill="#1E1712"/><path d="M60 67v4M60 71c-2 3-6 3-7.5 1M60 71c2 3 6 3 7.5 1" stroke="#1E1712" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M57 74.5h6v3.5a3 3 0 0 1-6 0z" fill="#E07A7A"/><ellipse cx="38" cy="87" rx="13" ry="8" fill="#F3E3CC"/><ellipse cx="82" cy="87" rx="13" ry="8" fill="#F3E3CC"/><path d="M34 83v5M40 83v5M78 83v5M84 83v5" stroke="#C8894E" stroke-width="1.4" stroke-linecap="round"/></svg>',
      blackcat: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M27 44 31 7 57 30Z" fill="#241A14"/><path d="M93 44 89 7 63 30Z" fill="#241A14"/><path d="M33 36 34 17 48 30Z" fill="#5A4034"/><path d="M87 36 86 17 72 30Z" fill="#5A4034"/><ellipse cx="60" cy="56" rx="37" ry="32" fill="#241A14"/><g class="eyes"><ellipse cx="46" cy="55" rx="6" ry="6.4" fill="#F2B33D"/><ellipse cx="74" cy="55" rx="6" ry="6.4" fill="#F2B33D"/><ellipse cx="46" cy="55" rx="1.6" ry="5" fill="#1E1712"/><ellipse cx="74" cy="55" rx="1.6" ry="5" fill="#1E1712"/></g><path d="M56 66h8l-4 4.2z" fill="#C9786E"/><path d="M40 67 22 64M40 71 23 73M80 67 98 64M80 71 97 73" stroke="#FBF6EF" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="38" cy="87" rx="13" ry="8" fill="#2E231C"/><ellipse cx="82" cy="87" rx="13" ry="8" fill="#2E231C"/></svg>',
      bunny: '<svg viewBox="0 0 120 90" aria-hidden="true"><ellipse cx="45" cy="24" rx="9" ry="24" transform="rotate(-10 45 24)" fill="#F7EDE1" stroke="#E2CDB5" stroke-width="1.5"/><ellipse cx="75" cy="24" rx="9" ry="24" transform="rotate(10 75 24)" fill="#F7EDE1" stroke="#E2CDB5" stroke-width="1.5"/><ellipse cx="45" cy="26" rx="4" ry="17" transform="rotate(-10 45 26)" fill="#F4C3AE"/><ellipse cx="75" cy="26" rx="4" ry="17" transform="rotate(10 75 26)" fill="#F4C3AE"/><ellipse cx="60" cy="60" rx="32" ry="29" fill="#F7EDE1" stroke="#E2CDB5" stroke-width="1.5"/><g class="eyes"><circle cx="48" cy="57" r="4" fill="#1E1712"/><circle cx="72" cy="57" r="4" fill="#1E1712"/><circle cx="49.2" cy="55.7" r="1.3" fill="#fff"/><circle cx="73.2" cy="55.7" r="1.3" fill="#fff"/></g><path d="M57 66h6l-3 3.4z" fill="#D9746A"/><path d="M60 69.4c0 2.6-2.6 3.8-4.6 2.8M60 69.4c0 2.6 2.6 3.8 4.6 2.8" stroke="#6B4226" stroke-width="1.3" fill="none" stroke-linecap="round"/><ellipse cx="44" cy="68" rx="5" ry="3" fill="#F4C3AE" opacity=".6"/><ellipse cx="76" cy="68" rx="5" ry="3" fill="#F4C3AE" opacity=".6"/><ellipse cx="40" cy="87" rx="12" ry="7.5" fill="#F7EDE1" stroke="#E2CDB5" stroke-width="1.5"/><ellipse cx="80" cy="87" rx="12" ry="7.5" fill="#F7EDE1" stroke="#E2CDB5" stroke-width="1.5"/></svg>'
    };
    var order = ["cat", "dog", "blackcat", "bunny"];
    var spots = [80, 12, 66, 24, 86, 40];   // % from the left, varied so the animals don't line up
    var hosts = [];
    function add(host, animal, left) {
      if (!host) return;
      host.classList.add("peek-host");
      var p = document.createElement("div");
      p.className = "peek";
      p.style.left = left + "%";
      p.innerHTML = '<div class="peek-inner">' + A[animal] + '</div>';
      host.insertBefore(p, host.firstChild);   // first, so :last-child rules on the host still apply
      hosts.push(host);
    }
    var n = 0;
    function next() { return order[n++ % order.length]; }
    function spot() { return spots[(n - 1) % spots.length]; }

    document.querySelectorAll("#about .panel, #contact .panel").forEach(function (el) { add(el, next(), spot()); });
    var members = document.querySelectorAll("#team-grid .member");
    [1, 3].forEach(function (i) { if (members[i]) add(members[i], next(), 50); });
    add(document.getElementById("gallery"), next(), 82);
    document.querySelectorAll("#courses .doc-list").forEach(function (el, i) { add(el, next(), i % 2 ? 72 : 88); });   // right side, clear of the section headings
    add(document.querySelector("footer"), "cat", 88);

    var peeks = function (host) { return host.querySelectorAll(":scope > .peek"); };
    if (!("IntersectionObserver" in window)) {
      hosts.forEach(function (h) { peeks(h).forEach(function (p) { p.classList.add("up"); }); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        peeks(e.target).forEach(function (p) {
          if (e.isIntersecting) setTimeout(function () { p.classList.add("up"); }, 150 + Math.random() * 350);
          else p.classList.remove("up");
        });
      });
    }, { threshold: 0.25 });
    hosts.forEach(function (h) { io.observe(h); });
  })();
})();
