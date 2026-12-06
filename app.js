/* VDV RENOVATION: большой куб, просмотр комнат, стена слой за слоем, выбор отделки, заявка. Без библиотек. */
(function () {
  "use strict";
  var V = window.VDV, R = V.ROOMS;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var el = function (tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var full = function (n) { return "assets/" + n + ".webp"; };
  var small = function (n) { return "assets/" + n + "-800.webp"; };
  var setImg = function (img, name, w, sizes) {
    img.removeAttribute("srcset");
    img.sizes = sizes; img.srcset = small(name) + " 800w, " + full(name) + " " + w + "w"; img.src = full(name);
  };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var get = function (id) { return R[id] || V.EXTRA[id]; };

  /* ---- 1 · большой куб --------------------------------------------------- */
  (function () {
    var hero = $("#hero"), list = $("#roomList"), cube = $("#heroCube"), box = $("#heroBox");
    var faces = $$(".cube__face", box), sides = $$(".cube__side", box), live = $("#heroLive");
    var seg = $$("#heroMode button"), open = $("#heroOpen");
    var cur = V.ROOM_ORDER[0], mode = "after", step = 0, timer = 0, ticket = 0;
    var sizes = "(max-width: 860px) 70vw, 42vw";

    V.ROOM_ORDER.forEach(function (id) {
      var b = el("button", "", R[id].n); b.type = "button"; b.dataset.id = id; b.setAttribute("aria-pressed", String(id === cur));
      b.addEventListener("click", function () { if (id === cur && mode === "after" && !mouse) view(id, cube); else go(id, "after"); });
      if (mouse) {
        b.addEventListener("pointerenter", function () { clearTimeout(timer); timer = setTimeout(function () { if (id !== cur) go(id, "after"); }, 110); });
        b.addEventListener("pointerleave", function () { clearTimeout(timer); });
      }
      list.appendChild(b);
    });

    function paint() {
      var room = R[cur];
      document.documentElement.style.setProperty("--room", room.c);
      document.body.style.setProperty("--room", room.c);
      $$("button", list).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.id === cur)); });
      seg.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
        if (b.dataset.mode === "before") b.disabled = !room.before;
      });
      cube.setAttribute("aria-label", "Открыть: " + room.n);
      live.textContent = room.n + ", " + (mode === "after" ? "стало" : "было") + ". Пример интерьера";
    }
    // новая картинка кладётся на нижнюю (невидимую) грань, потом куб поворачивается к ней
    function go(id, m) {
      if (id === cur && m === mode) return;
      cur = id; mode = m; paint();
      var room = R[id], name = m === "before" && room.before ? room.before : room.after, mine = ++ticket;
      var probe = new Image(); probe.sizes = sizes; probe.srcset = small(name) + " 800w, " + full(name) + " " + room.w + "w"; probe.src = full(name);
      var turn = function () {
        if (mine !== ticket) return;
        step--; var i = ((step % 4) + 4) % 4;
        setImg($("img", faces[i]), name, room.w, sizes);
        sides.forEach(function (s) { s.style.backgroundImage = "url(" + full(room.side) + ")"; });
        box.style.setProperty("--spin", (-90 * step) + "deg");
      };
      (probe.decode ? probe.decode() : Promise.resolve()).then(turn, turn);
    }
    seg.forEach(function (b) { b.addEventListener("click", function () { go(cur, b.dataset.mode); }); });
    cube.addEventListener("click", function () { view(cur, cube); });
    open.addEventListener("click", function () { view(cur, cube); });

    setImg($("img", faces[0]), R[cur].after, R[cur].w, sizes); $("img", faces[0]).fetchPriority = "high";
    setImg($("img", faces[1]), R.bath.after, R.bath.w, sizes);
    setImg($("img", faces[2]), R.kitchen.after, R.kitchen.w, sizes);
    setImg($("img", faces[3]), R.bedroom.after, R.bedroom.w, sizes);
    sides.forEach(function (s) { s.style.backgroundImage = "url(" + full(R[cur].side) + ")"; });
    paint();

    // один приветственный оборот
    if (!still.matches) {
      box.style.transition = "none"; box.style.setProperty("--spin", "-180deg");
      requestAnimationFrame(function () { requestAnimationFrame(function () { box.style.transition = ""; box.style.setProperty("--spin", (-90 * step) + "deg"); }); });
    }
    if (mouse) hero.addEventListener("pointermove", function (e) {
      cube.style.setProperty("--mx", (e.clientX / window.innerWidth * 2 - 1).toFixed(3));
      cube.style.setProperty("--my", (1 - e.clientY / window.innerHeight * 2).toFixed(3));
    }, { passive: true });
  })();

  /* ---- просмотр комнаты --------------------------------------------------- */
  var dlg = $("#view"), range = $("#viewRange"), pic = $("#viewPic"), viewId = null, from = null, viewList = V.ROOM_ORDER;
  function fill(id) {
    var room = get(id); viewId = id;
    $("#viewTitle").textContent = room.n;
    $("#viewWorks").innerHTML = room.works.map(function (w) { return "<li>" + w + "</li>"; }).join("");
    var sizes = "(max-width: 860px) 100vw, 73vw";
    setImg($("#viewAfter"), room.after, room.w, sizes); $("#viewAfter").alt = "Пример: " + room.n.toLowerCase() + (room.before ? " после ремонта" : "");
    dlg.classList.toggle("is-single", !room.before);
    if (room.before) { setImg($("#viewBefore"), room.before, room.w, sizes); $("#viewBefore").alt = "Пример: " + room.n.toLowerCase() + " до ремонта"; }
    else { $("#viewBefore").removeAttribute("srcset"); $("#viewBefore").removeAttribute("src"); $("#viewBefore").alt = ""; }
    range.value = 35; cut();
    dlg.style.setProperty("--room", room.c); dlg.scrollTop = 0;
  }
  function cut() {
    var v = +range.value; pic.style.setProperty("--cut", v + "%");
    $("#viewTagL").style.opacity = v < 12 ? 0 : 1; $("#viewTagR").style.opacity = v > 88 ? 0 : 1;
  }
  function view(id, origin, listIds) {
    viewList = listIds || V.ROOM_ORDER; from = origin || null; fill(id);
    dlg.showModal(); document.documentElement.style.overflow = "hidden";
    if (!still.matches && origin && dlg.animate) {
      var r = origin.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      dlg.animate([
        { clipPath: "inset(" + Math.max(0, r.top) + "px " + Math.max(0, W - r.right) + "px " + Math.max(0, H - r.bottom) + "px " + Math.max(0, r.left) + "px)" },
        { clipPath: "inset(0px)" }
      ], { duration: 620, easing: "cubic-bezier(.22,1,.36,1)" });
    }
  }
  range.addEventListener("input", cut);
  $("#viewClose").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("close", function () { document.documentElement.style.overflow = ""; if (from && from.isConnected) from.focus({ preventScroll: true }); });
  $("#viewNext").addEventListener("click", function () {
    var i = viewList.indexOf(viewId); fill(viewList[(i + 1) % viewList.length]);
    if (!still.matches && pic.animate) pic.animate([{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0)" }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
  });
  $("#viewCalc").addEventListener("click", function () {
    var room = get(viewId); from = null; dlg.close();
    order.add({ room: room.room || viewId, works: room.pick });
    $("#raschet").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  });

  /* ---- 2 · стена слой за слоем: прокрутка кладёт слои один на другой -------- */
  (function () {
    var sec = $("#sloi"), wall = $("#wall3d"), steps = $("#layerSteps"), fin = $("#layerFinish");
    if (!sec) return;
    var N = V.LAYERS.length, lay = [], items = [], chips = [], raf = 0;
    V.LAYERS.forEach(function (x, i) {
      var d = el("div", "lay lay--" + i, '<span class="lay__num">' + (i + 1) + "</span>"); d.style.setProperty("--i", i);
      wall.appendChild(d); lay.push(d);
      var li = el("li", "", "<b>" + x.n + "</b><span>" + x.text + "</span>"); li.dataset.n = "0" + (i + 1); steps.appendChild(li); items.push(li);
    });
    var top = lay[N - 1];
    V.FINS.forEach(function (f, i) {
      var b = el("button", "fin", "<i></i>" + f.n); b.type = "button";
      var sw = $("i", b); if (f.img) sw.style.backgroundImage = "url(assets/" + f.img + "-sq.webp)"; else sw.style.backgroundColor = f.color;
      b.addEventListener("click", function () { setFin(i); });
      fin.appendChild(b); chips.push(b);
    });
    function setFin(i) {
      var f = V.FINS[i];
      chips.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); });
      top.style.backgroundColor = f.color || "";
      top.style.backgroundImage = f.img ? "url(assets/" + f.img + ".webp)" : "";
      top.dataset.fin = f.id;
      $("span", items[N - 1]).textContent = V.LAYERS[N - 1].text + (f.note ? " " + f.note : "");
    }
    function frame() {
      raf = 0;
      var r = sec.getBoundingClientRect(), total = Math.max(1, sec.offsetHeight - window.innerHeight);
      var p = still.matches ? 1 : clamp(-r.top / total / .9, 0, 1), v = 1 + p * (N - 1), on = 0;
      lay.forEach(function (d, i) { var k = clamp(v - i, 0, 1); d.style.setProperty("--p", k.toFixed(3)); if (k > .5) on = i; });
      items.forEach(function (li, i) { li.classList.toggle("is-on", i === on); li.classList.toggle("is-done", i < on); });
      sec.classList.toggle("is-last", on === N - 1);
    }
    var ask = function () { if (!raf) raf = requestAnimationFrame(frame); };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    setFin(0); frame();
  })();

  /* ---- 3 · выбор отделки: точка на фото открывает образец и варианты --------- */
  (function () {
    var tabs = $("#finishRooms"), img = $("#finishImg"), dots = $("#finishDots"), photo = $("#finishPhoto");
    if (!tabs) return;
    var M = V.MAT, K = V.KIND, room = 0, dot = 0, opt = null, btns = [];
    V.FINISH.forEach(function (r, i) {
      var b = el("button", "", r.n); b.type = "button"; b.id = "fin-" + r.id; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "finishPhoto");
      b.addEventListener("click", function () { if (i !== room) showRoom(i); });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        e.preventDefault(); showRoom((room + d + btns.length) % btns.length); btns[room].focus();
      });
      tabs.appendChild(b); btns.push(b);
    });
    function showRoom(i, first) {
      room = i; var r = V.FINISH[i];
      btns.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      photo.setAttribute("aria-labelledby", btns[i].id);
      setImg(img, r.img, r.w, "(max-width: 860px) 100vw, 60vw"); img.alt = r.alt;
      if (!first && !still.matches && photo.animate) photo.animate([{ opacity: .25, transform: "scale(1.015)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
      dots.innerHTML = "";
      r.dots.forEach(function (d, j) {
        var b = el("button", "dot", '<span class="dot__label">' + K[d.k].n + "</span>"); b.type = "button";
        b.style.left = d.x + "%"; b.style.top = d.y + "%"; b.style.setProperty("--d", j * .35 + "s");
        if (d.x > 72) b.classList.add("dot--l");
        b.setAttribute("aria-label", K[d.k].n + ": показать материал");
        b.addEventListener("click", function () { showDot(j); });
        dots.appendChild(b);
      });
      showDot(0);
    }
    function showDot(j) {
      dot = j; var r = V.FINISH[room], d = r.dots[j], wrap = $("#matOpts");
      $$(".dot", dots).forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === j)); });
      $("#matKind").textContent = K[d.k].n + " · " + r.n.toLowerCase();
      wrap.innerHTML = "";
      K[d.k].opts.forEach(function (id) {
        var m = M[id], b = el("button", "opt", "<i></i><span>" + m.n + "</span>" + (id === d.mat ? "<em>на фото</em>" : "")); b.type = "button"; b.dataset.id = id;
        var sw = $("i", b);
        if (m.img) sw.style.backgroundImage = "url(assets/" + m.img + "-sq.webp)"; else sw.style.backgroundColor = r.paint;
        b.addEventListener("click", function () { showMat(id); });
        wrap.appendChild(b);
      });
      wrap.hidden = K[d.k].opts.length < 2;
      showMat(d.mat, true);
    }
    function showMat(id, quiet) {
      opt = id; var m = M[id], r = V.FINISH[room], d = r.dots[dot], pic = $("#matPic"), im = $("#matImg");
      if (m.img) {
        im.hidden = false; im.src = "assets/" + m.img + ".webp"; im.alt = "Образец: " + m.n.toLowerCase();
        pic.style.backgroundImage = ""; pic.style.backgroundColor = "";
      } else { // покраска: крупный кадр стены с этого же фото или цвет стены
        im.hidden = true; im.removeAttribute("src"); im.alt = "";
        pic.style.backgroundColor = r.paint;
        pic.style.backgroundImage = d.mat === "paint" ? "url(assets/" + r.img + ".webp)" : "";
        pic.style.backgroundPosition = d.x + "% " + d.y + "%";
      }
      $("#matName").textContent = m.n; $("#matText").textContent = m.text;
      $$(".opt", $("#matOpts")).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.id === id)); });
      $("#matStatus").textContent = "";
      if (!quiet && !still.matches && pic.animate) pic.animate([{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0)" }], { duration: 560, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    $("#matAdd").addEventListener("click", function () {
      var r = V.FINISH[room], m = M[opt];
      order.add({ room: r.id, works: [m.work] });
      $("#matStatus").textContent = "Добавили в заявку: " + r.n.toLowerCase() + ", " + m.n.toLowerCase();
    });
    showRoom(0, true);
  })();

  /* ---- 6 · что можно заказать (вкладки; стекло рисует glass.js) ------------ */
  (function () {
    var tabs = $("#infoTabs"), sec = $("#uslugi"), panel = $("#infoPanel"), btns = [], cur = 0;
    V.INFO.forEach(function (x, i) {
      var b = el("button", "", x.n); b.type = "button"; b.id = "tab-" + x.id; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "infoPanel");
      b.addEventListener("click", function () { show(i); });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        e.preventDefault(); show((cur + d + btns.length) % btns.length); btns[cur].focus();
      });
      tabs.appendChild(b); btns.push(b);
    });
    function show(i) {
      cur = i; var x = V.INFO[i];
      btns.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      panel.setAttribute("aria-labelledby", btns[i].id);
      $("#infoLead").textContent = x.lead;
      $("#infoList").innerHTML = x.list.map(function (t) { return "<li>" + t + "</li>"; }).join("");
      sec.style.setProperty("--ic", x.c);
      window.dispatchEvent(new CustomEvent("vdv:info", { detail: x }));
    }
    $("#infoCalc").addEventListener("click", function () { order.add({ place: V.INFO[cur].place }); });
    show(0);
  })();

  /* ---- 7 · заявка ---------------------------------------------------------- */
  var order = (function () {
    var form = $("#orderForm"), out = $("#orderText"), send = $("#orderSend"), status = $("#orderStatus");
    var chip = function (wrap, type, name, value, label) {
      var l = el("label", "chip", '<input type="' + type + '" name="' + name + '" value="' + value + '"><span>' + label + "</span>"); wrap.appendChild(l);
    };
    [["квартира", "Квартира"], ["дом", "Дом"], ["офис", "Офис"]].forEach(function (x) { chip($("#fPlace"), "radio", "place", x[0], x[1]); });
    V.ROOM_ORDER.forEach(function (id) { chip($("#fRooms"), "checkbox", "room", id, R[id].n); });
    V.WORKS.forEach(function (w) {
      $("#fWorks").appendChild(el("label", "work", '<input type="checkbox" name="work" value="' + w[0] + '">' +
        '<span class="work__box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19 7.500"/></svg></span>' +
        '<span class="work__name">' + w[1] + '</span><span class="work__price">цену уточнить</span><span class="work__text">' + w[2] + "</span>"));
    });
    var on = function (n) { return $$('input[name="' + n + '"]:checked', form).map(function (i) { return i.value; }); };
    function text() {
      var place = on("place")[0], rooms = on("room").map(function (id) { return R[id].n.toLowerCase(); });
      var works = on("work").map(function (k) { return V.WORKS.filter(function (w) { return w[0] === k; })[0][1].toLowerCase(); });
      var t = ["Здравствуйте! Хочу рассчитать ремонт."];
      if (place) t.push("Где: " + place + ".");
      if (rooms.length) t.push("Комнаты: " + rooms.join(", ") + ".");
      if (works.length) t.push("Работы: " + works.join(", ") + ".");
      return t.join("\n");
    }
    function show() { out.textContent = text(); status.textContent = ""; }
    form.addEventListener("change", show);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    // текст копируется в буфер, потом открывается мессенджер; пока ссылки нет – честно говорим об этом
    send.addEventListener("click", function (e) {
      var slot = send.getAttribute("href").indexOf("{{") > -1;
      if (slot) e.preventDefault();
      var say = function (ok) {
        status.textContent = (ok ? "Текст скопирован. " : "Скопируйте текст сообщения. ") + (slot ? "Ссылка на мессенджер появится, когда компания пришлёт контакт." : "Вставьте его в чат.");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text()).then(function () { say(true); }, function () { say(false); });
      else say(false);
    });
    show();
    return {
      add: function (o) {
        var tick = function (n, v) { var i = $('input[name="' + n + '"][value="' + v + '"]', form); if (i) i.checked = true; };
        if (o.place) tick("place", o.place);
        if (o.room) tick("room", o.room);
        (o.works || []).forEach(function (w) { tick("work", w); });
        show();
      }
    };
  })();

})();
