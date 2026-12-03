/* KERI 50년 온라인역사관 — 화면 동작 (외부 라이브러리 없음) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, "0"); };

  /* ── 전체 메뉴 ── */
  var menu = $("#menu");
  if (menu) {
    var opener = null;
    var setMenu = function (open) {
      menu.classList.toggle("open", open);
      $$("[aria-controls='menu']").forEach(function (b) { b.setAttribute("aria-expanded", open); });
      document.body.style.overflow = open ? "hidden" : "";
      if (open) { opener = document.activeElement; $(".menu-close", menu).focus(); } else if (opener) opener.focus();
    };
    $$("[aria-controls='menu']").forEach(function (b) { b.addEventListener("click", function () { setMenu(true); }); });
    $(".menu-close", menu).addEventListener("click", function () { setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); });
  }

  /* ── 메인 카드 회전 (가운데 카드가 선택) ── */
  var track = $(".flow-track");
  if (track) {
    var cards = $$(".flow-card", track), n = cards.length, active = 0;
    var dots = $(".flow-dots");
    dots.innerHTML = cards.map(function (c, i) { return '<button type="button" aria-label="' + (i + 1) + '번 메뉴 보기"></button>'; }).join("");
    var dotBtns = $$("button", dots);
    function layout() {
      var w = track.getBoundingClientRect().width;
      var gap = window.innerWidth < 640 ? 0.52 : 0.78;
      cards.forEach(function (c, i) {
        var d = i - active;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        var ad = Math.abs(d);
        c.style.transform = "translateX(" + (d * w * gap) + "px) translateZ(" + (-ad * 180) + "px) rotateY(" + (-d * 32) + "deg) scale(" + (1 - ad * 0.08) + ")";
        c.style.zIndex = 10 - ad;
        c.style.opacity = ad > 2 ? 0 : 1 - ad * 0.18;
        c.style.filter = ad ? "brightness(" + (1 - ad * 0.25) + ")" : "";
        c.setAttribute("aria-current", d === 0);
        c.tabIndex = d === 0 ? 0 : -1;
      });
      dotBtns.forEach(function (b, i) { b.setAttribute("aria-current", i === active); });
    }
    function go(i) { active = (i + n) % n; layout(); }
    cards.forEach(function (c, i) {
      c.addEventListener("click", function (e) { if (i !== active) { e.preventDefault(); go(i); } });
    });
    dotBtns.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });
    $(".flow-btn.prev").addEventListener("click", function () { go(active - 1); });
    $(".flow-btn.next").addEventListener("click", function () { go(active + 1); });
    document.addEventListener("keydown", function (e) {
      if (menu && menu.classList.contains("open")) return;
      if (e.key === "ArrowLeft") go(active - 1);
      if (e.key === "ArrowRight") go(active + 1);
    });
    var sx = null;
    track.parentNode.addEventListener("pointerdown", function (e) { sx = e.clientX; });
    track.parentNode.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { go(active + (dx < 0 ? 1 : -1)); }
    });
    window.addEventListener("resize", layout);
    layout();
  }

  /* ── 키워드 ── */
  var grid = $("#kw-grid");
  if (grid && window.KERI_KEYWORDS) {
    var K = window.KERI_KEYWORDS;
    var OPEN = K.filter(function (k) { return k.open; }).length;
    // 오픈된 키워드만 사진·제목·검색 대상. 나머지는 번호 + "오픈 예정" (전기연 요청 2026-11-03)
    function render(q) {
      var list = K.filter(function (k) {
        return !q || pad(k.no) === q || (k.open && (k.title + " " + k.body.map(function (b) { return typeof b === "string" ? b : (b.h || b.s || ""); }).join(" ")).toLowerCase().indexOf(q.toLowerCase()) > -1);
      });
      $("#kw-count").innerHTML = q ? "<b>" + list.length + "</b>개 키워드" : "<b>" + OPEN + "</b>개 오픈 · 전체 " + K.length + "개 키워드";
      grid.innerHTML = list.map(function (k) {
        if (!k.open) return '<li><div class="kw-tile soon" aria-label="' + pad(k.no) + '번 키워드 오픈 예정"><span class="cap"><span class="num">' + pad(k.no) + '</span><span class="ttl">오픈 예정</span></span></div></li>';
        return '<li><button class="kw-tile" type="button" data-no="' + k.no + '">' +
          '<img src="' + esc(k.image) + '" alt="" loading="lazy">' +
          '<span class="cap"><span class="num">' + pad(k.no) + '</span><span class="ttl">' + esc(k.title) + "</span></span></button></li>";
      }).join("");
      $("#kw-empty").hidden = list.length > 0;
    }
    render("");
    // 공개 단계 표시: 10개 단위로, 오픈된 차수는 파란색 + "오픈" (자료의 open 값에 맞춰 자동)
    var phases = $("#kw-phases");
    if (phases) {
      var ph = [];
      for (var i = 0; i * 10 < K.length; i++) {
        var on = OPEN > i * 10, all = OPEN >= (i + 1) * 10;   // 한 차수의 일부만 열렸으면 "일부 오픈"
        ph.push("<li" + (on ? ' class="on"' : "") + ">" + (i + 1) + "차 " + pad(i * 10 + 1) + "~" + pad((i + 1) * 10) + (all ? " 오픈" : on ? " 일부 오픈" : " 오픈 예정") + "</li>");
      }
      phases.innerHTML = ph.join("");
    }
    $("#kw-q").addEventListener("input", function (e) { render(e.target.value.trim()); });
    grid.addEventListener("click", function (e) { var b = e.target.closest(".kw-tile"); if (b) open(+b.dataset.no); });

    var modal = $("#kw-modal"), sheet = $(".sheet", modal), cur = 0;
    // 휴대폰에서 긴 문단은 문장 경계(…다.)에서 나눠 읽기 쉽게 한다 (전기연 요청 2026-10-26)
    var narrow = window.matchMedia("(max-width: 640px)");
    function split(text) {
      if (!narrow.matches || text.length < 220) return [text];
      // "다." 뒤에 공백/끝이 올 때만 문장 경계로 본다 (2,258.86 같은 소수점에서 끊기던 문제 — 전기연 2차 요청 2026-11-03)
      var sents = text.match(/.*?다\.(?=\s|$)\s*|.+$/g) || [text], out = [], buf = "";
      sents.forEach(function (x) {
        if (buf && (buf + x).length > 170) { out.push(buf.trim()); buf = ""; }
        buf += x;
      });
      if (buf.trim()) out.push(buf.trim());
      return out;
    }
    function open(no) {
      var k = K[no - 1]; if (!k || !k.open) return;
      cur = no;
      $(".sheet-hd", modal).style.backgroundImage = "url(" + k.image + ")";
      $(".pill", modal).textContent = "KEYWORD " + pad(no);
      $("#kw-title").textContent = k.title;
      $(".photo-cap", modal).textContent = k.caption ? "사진 · " + k.caption : "";
      $(".sheet-bd", modal).innerHTML = k.body.map(function (b) {
        if (typeof b === "string") return split(b).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("");
        if (b.h) return "<h3>" + esc(b.h) + "</h3>";   // 중제목 (주황색 바)
        if (b.s) return "<h4>" + esc(b.s) + "</h4>";   // 소제목 (전기연 2026-12-03 원고부터)
        if (b.q) return "<blockquote><p>“" + esc(b.q) + "”</p><cite>" + esc(b.by) + "</cite></blockquote>";
        return '<figure><img src="' + esc(b.img) + '" alt="' + esc(b.cap) + '" loading="lazy"><figcaption>' + esc(b.cap) + "</figcaption></figure>";
      }).join("");
      var p = K[no - 2], nx = K[no] && K[no].open ? K[no] : null;
      var pb = $(".sheet-nav .prev", modal), nb = $(".sheet-nav .next", modal);
      pb.disabled = !p; nb.disabled = !nx;
      if (p) $("strong", pb).textContent = pad(p.no) + " " + p.title;
      if (nx) $("strong", nb).textContent = pad(nx.no) + " " + nx.title;
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
      sheet.scrollTop = 0;
      $(".sheet-x", modal).focus();
      history.replaceState(null, "", "#k" + pad(no));
    }
    function close() {
      modal.classList.remove("open");
      document.body.style.overflow = "";
      history.replaceState(null, "", location.pathname);
      var t = $('.kw-tile[data-no="' + cur + '"]'); if (t) t.focus();
    }
    $(".sheet-x", modal).addEventListener("click", close);
    $(".dim", modal).addEventListener("click", close);
    $(".sheet-nav .prev", modal).addEventListener("click", function () { open(cur - 1); });
    $(".sheet-nav .next", modal).addEventListener("click", function () { open(cur + 1); });
    document.addEventListener("keydown", function (e) {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft" && cur > 1) open(cur - 1);
      if (e.key === "ArrowRight" && cur < OPEN) open(cur + 1);
      if (e.key === "Tab") {
        var f = $$("button:not([disabled])", sheet), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var m = location.hash.match(/^#k(\d{1,2})$/);
    if (m) open(+m[1]);
  }

  /* ── 영상: 탭으로 분류, 카드 3칸(빈 칸은 "영상 준비 중"), 카드 누르면 팝업 재생 (목록은 assets/js/videos.js, 화면 구성은 전기연 1104 요청) ── */
  var vlist = $("#v-list");
  if (vlist && window.KERI_VIDEOS) {
    var V = window.KERI_VIDEOS, CAT = { anniv: "50주년 기념영상", congrats: "대국민 축하영상", sketch: "50주년 행사스케치" };
    var vmodal = $("#v-modal"), vlast = null;
    function renderV(cat) {
      // 전체 탭 = 배너 + 카드 목록 / 개별 탭 = 영상이 있으면 제목 + 영상 크게, 없으면 COMING SOON 안내 (전기연 1104 탭별 구성)
      var list = V.filter(function (v) { return !cat || v.cat === cat; });
      $("#v-all").hidden = !!cat;
      $("#v-plays").hidden = !cat || !list.length;
      $("#v-soon").hidden = !cat || !!list.length;
      if (!cat) {
        var html = list.map(function (v) {
          return '<li><button class="vcard" type="button" data-id="' + v.id + '"><span class="thumb"><img src="https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg" alt="" loading="lazy"></span>' +
            '<span class="k">' + (CAT[v.cat] || "") + (v.award ? " · <b>" + esc(v.award) + "</b>" : "") + '</span><strong>' + esc(v.title) + "</strong><small>" + esc(v.date || "") + "</small></button></li>";
        });
        while (html.length < 3 || html.length % 3) html.push('<li class="empty">영상 준비 중</li>');
        vlist.innerHTML = html.join("");
      } else if (list.length) {
        $("#v-plays").innerHTML = list.map(function (v) {
          return '<article class="vplay">' + (v.award ? '<p class="award">' + esc(v.award) + "</p>" : "") + "<h2>" + esc(v.title) + "</h2>" +
            '<div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0" title="' + esc(v.title) + '" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe></div>' +
            (v.date ? "<small>" + esc(v.date) + "</small>" : "") + "</article>";
        }).join("");
      } else {
        $("#v-plays").innerHTML = "";
        var nm = CAT[cat] || "";  // "대국민 축하영상"처럼 이름이 '영상'으로 끝나면 "영상은", 아니면 "행사스케치 영상은"
        $("#v-soon-title").textContent = nm + (/영상$/.test(nm) ? "은" : " 영상은") + " 준비 중입니다";
      }
    }
    function openV(v) {
      $("#v-frame").src = "https://www.youtube-nocookie.com/embed/" + v.id + "?rel=0&autoplay=1";
      $("#v-cat").textContent = CAT[v.cat] || "";
      $("#v-title").textContent = v.title;
      vmodal.classList.add("open");
      document.body.style.overflow = "hidden";
      $(".sheet-x", vmodal).focus();
    }
    function closeV() {
      vmodal.classList.remove("open");
      $("#v-frame").src = "";
      document.body.style.overflow = "";
      if (vlast) vlast.focus();
    }
    vlist.addEventListener("click", function (e) {
      var b = e.target.closest(".vcard"); if (!b) return;
      vlast = b;
      openV(V.filter(function (v) { return v.id === b.dataset.id; })[0]);
    });
    $(".sheet-x", vmodal).addEventListener("click", closeV);
    $(".dim", vmodal).addEventListener("click", closeV);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && vmodal.classList.contains("open")) closeV(); });
    $("#v-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[role='tab']"); if (!b) return;
      $$("[role='tab']", $("#v-tabs")).forEach(function (t) { t.setAttribute("aria-selected", t === b); });
      renderV(b.dataset.cat);
    });
    renderV("");
  }
})();

/* 검토용 배포본: PDF를 올리지 않은 경우 안내 (deploy.py가 data-pending을 붙인다) */
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a[data-pending]");
  if (!a) return;
  e.preventDefault();
  alert("검토용 미리보기에서는 역사서 PDF를 제공하지 않습니다.\n정식 오픈 시 바로보기·다운로드가 가능합니다.");
});
