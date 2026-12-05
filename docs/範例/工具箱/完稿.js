/* 完稿.js：把完稿.html 裡的 Markdown 區塊變成好讀的頁面，並提供「複製」按鈕。
   AI 不需要改這個檔。完稿.html 只要放：
   <script type="text/markdown" data-version="1" data-note="第一次寫好" data-platform="部落格"> ...Markdown... </script>
   最後一行引用：<script src="../../工具箱/完稿.js"></script>
   版本：版本號最大的是「現在這版」；某個平台這版沒寫，就沿用上一版。
   data-from="2" 表示這版內容跟第 2 版一樣（回到第 2 版）。內容空白的區塊＝這版拿掉這個平台。
   MIT License */
(function () {
  "use strict";

  // 平台設定：copy = rich（保留標題粗體，貼到部落格／電子報編輯器）或 plain（純文字，貼到社群）
  var PLATFORMS = {
    "部落格":   { copy: "rich",  limit: 0,     min: 600,     tip: "貼到部落格後台：標題貼標題欄，內文貼內文欄。圖片要另外上傳。" },
    "電子報":   { copy: "rich",  limit: 0,     tip: "貼到電子報編輯器，圖片要另外上傳。" },
    "粉專":     { copy: "plain", limit: 63206, tip: "貼到 Facebook 貼文。前兩行最重要（後面會被「查看更多」折起來）。" },
    "IG":       { copy: "plain", limit: 2200,  tip: "貼到 Instagram 說明欄。貼文裡的連結點不開，請放個人簡介。主題標籤最多 5 個。", hashtagMax: 5 },
    "Threads":  { copy: "plain", limit: 500,   tip: "貼到 Threads，一則最多 500 字。" },
    "LINE":     { copy: "plain", limit: 0,     tip: "貼到 LINE 官方帳號的文字訊息。一則講一件事，越短越好。" },
    "LinkedIn": { copy: "plain", limit: 3000,  tip: "貼到 LinkedIn 貼文，最多 3,000 字。" }
  };
  var NOTE_NAMES = ["備註", "注意", "請確認"];

  // ---------- Markdown → HTML（只支援寫文章用得到的語法） ----------
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function inline(s) {
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    return s;
  }
  function mdToHtml(md) {
    var lines = md.replace(/\r\n?/g, "\n").split("\n");
    var out = [], para = [], list = null, quote = [], table = [];
    function flushPara() { if (para.length) { out.push("<p>" + inline(para.join(" ")) + "</p>"); para = []; } }
    function flushList() { if (list) { out.push("<" + list.tag + ">" + list.items.map(function (i) { return "<li>" + inline(i) + "</li>"; }).join("") + "</" + list.tag + ">"); list = null; } }
    function flushQuote() { if (quote.length) { out.push("<blockquote><p>" + inline(quote.join(" ")) + "</p></blockquote>"); quote = []; } }
    function cells(row) { return row.replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); }); }
    function flushTable() {
      if (!table.length) return;
      var rows = table.filter(function (r) { return !/^\|?\s*:?-{2,}/.test(r); });
      var html = "<table>";
      rows.forEach(function (r, i) {
        var tag = i === 0 ? "th" : "td";
        html += "<tr>" + cells(r).map(function (c) { return "<" + tag + ">" + inline(c) + "</" + tag + ">"; }).join("") + "</tr>";
      });
      out.push(html + "</table>"); table = [];
    }
    function flushAll() { flushPara(); flushList(); flushQuote(); flushTable(); }
    lines.forEach(function (raw) {
      var line = raw.trim(), m;
      if (!line) { flushAll(); return; }
      if (/^\|.*\|$/.test(line)) { flushPara(); flushList(); flushQuote(); table.push(line); return; }
      flushTable();
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { flushAll(); var n = m[1].length; out.push("<h" + n + ">" + inline(m[2]) + "</h" + n + ">"); return; }
      if (/^(-{3,}|\*{3,})$/.test(line)) { flushAll(); out.push("<hr>"); return; }
      if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); return; }
      if ((m = line.match(/^[-*+]\s+(.*)$/))) { flushPara(); flushQuote(); if (!list || list.tag !== "ul") { flushList(); list = { tag: "ul", items: [] }; } list.items.push(m[1]); return; }
      if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { flushPara(); flushQuote(); if (!list || list.tag !== "ol") { flushList(); list = { tag: "ol", items: [] }; } list.items.push(m[1]); return; }
      if ((m = line.match(/^!\[([^\]]*)\]\(待補圖片\)$/))) { flushAll(); out.push('<p class="ph">〔在這裡放圖片：' + esc(m[1]) + '〕</p>'); return; }
      if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) { flushAll(); out.push('<figure><img src="' + esc(m[2]) + '" alt="' + esc(m[1]) + '">' + (m[1] ? "<figcaption>" + esc(m[1]) + "</figcaption>" : "") + "</figure>"); return; }
      flushList(); flushQuote(); para.push(line);
    });
    flushAll();
    return out.join("\n");
  }

  // ---------- Markdown → 社群純文字 ----------
  function mdToPlain(md) {
    var lines = md.replace(/\r\n?/g, "\n").split("\n").map(function (l) {
      var t = l.trim();
      if (/^!\[[^\]]*\]\([^)]*\)$/.test(t)) return null;            // 圖片另外上傳
      if (/^(-{3,}|\*{3,})$/.test(t)) return "";
      if (/^\|?\s*:?-{2,}/.test(t) && /\|/.test(t)) return null;
      if (/^\|.*\|$/.test(t)) t = t.replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); }).join("｜");
      t = t.replace(/^#{1,4}\s+/, "");
      t = t.replace(/^>\s?/, "");
      t = t.replace(/^[-*+]\s+/, "• ");
      t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1 $2 ").replace(/ +$/, "");
      t = t.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1$2").replace(/`([^`]+)`/g, "$1");
      return t;
    }).filter(function (l) { return l !== null; });
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  // ---------- 複製 ----------
  function copyPlain(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return fallbackPlain(text); });
    return fallbackPlain(text);
  }
  function fallbackPlain(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = document.execCommand("copy"); document.body.removeChild(ta);
    return ok ? Promise.resolve() : Promise.reject();
  }
  function copyRich(html, text) {
    if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) {
      var item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([text], { type: "text/plain" })
      });
      return navigator.clipboard.write([item]).catch(function () { return fallbackRich(html); });
    }
    return fallbackRich(html);
  }
  function fallbackRich(html) {
    var div = document.createElement("div");
    div.contentEditable = "true"; div.innerHTML = html;
    div.style.position = "fixed"; div.style.left = "-9999px";
    document.body.appendChild(div);
    var range = document.createRange(); range.selectNodeContents(div);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    var ok = document.execCommand("copy"); sel.removeAllRanges(); document.body.removeChild(div);
    return ok ? Promise.resolve() : Promise.reject();
  }
  function button(label, fn) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.addEventListener("click", function () {
      fn().then(function () { b.textContent = "已複製 ✓"; b.classList.add("ok"); },
                function () { b.textContent = "複製失敗，請手動選取"; })
          .then(function () { setTimeout(function () { b.textContent = label; b.classList.remove("ok"); }, 2000); });
    });
    return b;
  }
  function count(s) { return Array.from(s.replace(/\n/g, "")).length; }

  // ---------- 畫面 ----------
  var css = [
    "*{box-sizing:border-box}",
    "body{margin:0;background:#f4f2ee;color:#222;font:17px/1.85 -apple-system,'PingFang TC','Microsoft JhengHei','Noto Sans TC',sans-serif}",
    ".wrap{max-width:760px;margin:0 auto;padding:24px 16px 80px}",
    ".top{background:#222;color:#fff;border-radius:12px;padding:14px 18px;font-size:15px;line-height:1.6}",
    ".top b{color:#ffd27a}",
    ".card{background:#fff;border-radius:12px;margin-top:20px;box-shadow:0 1px 3px rgba(0,0,0,.08);overflow:hidden}",
    ".bar{position:sticky;top:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 18px;background:#fff;border-bottom:1px solid #eee;z-index:1}",
    ".name{font-weight:700;font-size:16px;margin-right:auto}",
    ".meta{font-size:13px;color:#777}.meta.over{color:#c0392b;font-weight:700}",
    "button{font:inherit;font-size:15px;border:0;border-radius:8px;padding:8px 16px;background:#e8590c;color:#fff;cursor:pointer}",
    "button.ok{background:#2b8a3e}button.sub{background:#555}",
    ".tip{font-size:14px;color:#666;background:#faf8f4;padding:10px 18px;border-bottom:1px solid #eee}",
    ".body{padding:8px 24px 24px}",
    ".body h1{font-size:28px;line-height:1.4}.body h2{font-size:22px;margin-top:32px}.body h3{font-size:19px}",
    ".body img{max-width:100%;border-radius:8px}.body figure{margin:20px 0}.body figcaption{font-size:14px;color:#777}",
    ".body table{border-collapse:collapse;width:100%;margin:16px 0;font-size:15px}.body th,.body td{border:1px solid #ddd;padding:8px 10px;text-align:left;vertical-align:top}.body th{background:#faf5ef}",
    ".body .ph{border:2px dashed #e8a87c;border-radius:8px;padding:14px;color:#a0522d;background:#fffaf5;text-align:center}",
    ".body blockquote{margin:16px 0;padding:4px 16px;border-left:4px solid #e8590c;background:#fdf3ec}",
    ".plain{white-space:pre-wrap;font-size:16px;line-height:1.75}",
    ".note{background:#fff8db;border:1px solid #f0d36b}.note .bar{background:#fff8db;border-color:#f0d36b}",
    ".ver{margin-top:12px;font-size:15px;color:#555}.ver b{color:#e8590c}",
    ".hist{margin-top:28px;background:#fff;border-radius:12px;padding:6px 18px;box-shadow:0 1px 3px rgba(0,0,0,.08)}",
    ".hist>summary{cursor:pointer;font-weight:700;padding:10px 0}",
    ".hist .hint{font-size:14px;color:#777;margin:0 0 8px}",
    ".hist details{border-top:1px solid #eee;padding:6px 0}.hist details>summary{cursor:pointer;padding:6px 0}",
    ".hist .now{padding:10px 0;border-top:1px solid #eee}",
    ".hist .card{box-shadow:none;border:1px solid #eee}.hist .bar{position:static}",
    ".vdate{color:#999;font-size:14px}"
  ].join("\n");

  // ---------- 一個平台一張卡 ----------
  function makeCard(name, md) {
    var card = document.createElement("section"); card.className = "card";
    var bar = document.createElement("div"); bar.className = "bar";
    var title = document.createElement("span"); title.className = "name"; title.textContent = name;
    bar.appendChild(title);
    var body = document.createElement("div"); body.className = "body";

    if (NOTE_NAMES.indexOf(name) >= 0) {
      card.classList.add("note");
      title.textContent = "⚠ " + name + "（不用複製）";
      body.innerHTML = mdToHtml(md);
      card.appendChild(bar); card.appendChild(body); return card;
    }

    var conf = PLATFORMS[name] || { copy: "plain", limit: 0, tip: "" };
    if (conf.copy === "rich") {
      var m = md.match(/^#\s+(.+)$/m);
      var titleText = m ? m[1].trim() : "";
      var bodyMd = m ? md.replace(m[0], "").replace(/^\n+/, "") : md;
      var bodyHtml = mdToHtml(bodyMd);
      body.innerHTML = mdToHtml(md);
      var countMd = bodyMd.split(/^##\s*參考資料\s*$/m)[0];
      var bodyCount = count(mdToPlain(countMd));
      var len = document.createElement("span"); len.className = "meta"; len.textContent = "約 " + bodyCount + " 字";
      if (conf.min && bodyCount < conf.min) { len.textContent += "（偏短，建議 " + conf.min + " 字以上）"; len.classList.add("over"); }
      bar.appendChild(len);
      if (titleText) { var tb = button("複製標題", function () { return copyPlain(titleText); }); tb.classList.add("sub"); bar.appendChild(tb); }
      bar.appendChild(button("複製內文", function () { return copyRich(bodyHtml, mdToPlain(bodyMd)); }));
    } else {
      var text = mdToPlain(md);
      var n = count(text);
      var info = document.createElement("span"); info.className = "meta";
      info.textContent = n + " 字" + (conf.limit ? " / 上限 " + conf.limit : "");
      var warn = [];
      if (conf.limit && n > conf.limit) warn.push("超過上限");
      if (conf.hashtagMax) { var tags = (text.match(/#[^\s#]+/g) || []).length; if (tags > conf.hashtagMax) warn.push("主題標籤 " + tags + " 個，超過 " + conf.hashtagMax + " 個"); }
      if (warn.length) { info.textContent += "（" + warn.join("、") + "）"; info.classList.add("over"); }
      bar.appendChild(info);
      bar.appendChild(button("複製", function () { return copyPlain(text); }));
      body.className = "body plain"; body.textContent = text;
    }
    card.appendChild(bar);
    if (conf.tip) { var tip = document.createElement("div"); tip.className = "tip"; tip.textContent = conf.tip; card.appendChild(tip); }
    card.appendChild(body);
    return card;
  }

  // ---------- 版本 ----------
  function readVersions() {
    var vers = {};
    Array.prototype.slice.call(document.querySelectorAll('script[type="text/markdown"]')).forEach(function (el) {
      var v = parseInt(el.getAttribute("data-version"), 10); if (!(v > 0)) v = 1;
      var o = vers[v] || (vers[v] = { v: v, order: [], blocks: {}, note: "", date: "", from: 0 });
      var name = (el.getAttribute("data-platform") || "").trim();
      if (!o.note && el.getAttribute("data-note")) o.note = el.getAttribute("data-note").trim();
      if (!o.date && el.getAttribute("data-date")) o.date = el.getAttribute("data-date").trim();
      var f = parseInt(el.getAttribute("data-from"), 10); if (f > 0 && f < v) o.from = f;
      if (!name) return;                       // 只寫版本說明的區塊
      if (!(name in o.blocks)) o.order.push(name);
      o.blocks[name] = el.textContent.replace(/^\n+|\s+$/g, "");
    });
    var list = Object.keys(vers).map(Number).sort(function (a, b) { return a - b; });
    return { vers: vers, list: list };
  }
  // 算出某一版每個平台的內容：先拿上一版（或 data-from 那版），再蓋上這版寫的
  function resolve(V, v, depth) {
    var o = V.vers[v]; if (!o || depth > 50) return [];
    var base = [];
    if (o.from && V.vers[o.from]) base = resolve(V, o.from, depth + 1);
    else { var i = V.list.indexOf(v); if (i > 0) base = resolve(V, V.list[i - 1], depth + 1); }
    var map = {}, order = [];
    base.forEach(function (p) { map[p[0]] = p[1]; order.push(p[0]); });
    o.order.forEach(function (name) { if (!(name in map)) order.push(name); map[name] = o.blocks[name]; });
    var out = [];
    order.forEach(function (name) { if (map[name]) out.push([name, map[name]]); });   // 空白＝拿掉
    // 「請確認」一律放最上面
    out.sort(function (a, b) { return (NOTE_NAMES.indexOf(b[0]) >= 0) - (NOTE_NAMES.indexOf(a[0]) >= 0); });
    return out;
  }
  function noteText(o) {
    var t = o.note || (o.from ? "回到第 " + o.from + " 版" : (o.v === 1 ? "第一次寫好" : ""));
    var parts = t.split(/[｜|]/);                 // 「改了什麼｜你說：原話」→「改了什麼（你說：原話）」
    return parts.length > 1 ? parts[0].trim() + "（" + parts.slice(1).join("｜").trim() + "）" : t;
  }

  function build() {
    var style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
    var meta = document.createElement("meta"); meta.name = "viewport"; meta.content = "width=device-width,initial-scale=1"; document.head.appendChild(meta);
    var wrap = document.createElement("div"); wrap.className = "wrap";
    wrap.innerHTML = '<div class="top">這是你的完稿。按 <b>複製</b> 貼到平台就好。<br>想修改，回到 OpenCode 直接跟 AI 說哪裡要改。</div>';

    var V = readVersions();
    if (!V.list.length) { document.body.appendChild(wrap); return; }
    var cur = V.list[V.list.length - 1];

    if (V.list.length > 1) {
      var info = document.createElement("div"); info.className = "ver";
      var t = noteText(V.vers[cur]);
      info.innerHTML = "現在是 <b>第 " + cur + " 版</b>" + (t ? "　這版改了：" + esc(t) : "");
      wrap.appendChild(info);
    }
    resolve(V, cur, 0).forEach(function (p) { wrap.appendChild(makeCard(p[0], p[1])); });

    if (V.list.length > 1) {
      var hist = document.createElement("details"); hist.className = "hist";
      hist.innerHTML = "<summary>版本紀錄（" + V.list.length + " 版）</summary>" +
        '<p class="hint">點開可以看每一版的全文。想回到某一版，在 OpenCode 打：回到第 ' + V.list[0] + " 版</p>";
      V.list.slice().reverse().forEach(function (v) {
        var o = V.vers[v];
        var label = "第 " + v + " 版" + (o.date ? ' <span class="vdate">' + esc(o.date) + "</span>" : "") + "　" + esc(noteText(o));
        if (v === cur) {
          var now = document.createElement("div"); now.className = "now";
          now.innerHTML = label + "（現在這版，就是上面那份）";
          hist.appendChild(now); return;
        }
        var d = document.createElement("details");
        d.innerHTML = "<summary>" + label + "</summary>";
        var filled = false;
        d.addEventListener("toggle", function () {          // 點開才產生，頁面比較輕
          if (!d.open || filled) return; filled = true;
          resolve(V, v, 0).forEach(function (p) { d.appendChild(makeCard(p[0], p[1])); });
        });
        hist.appendChild(d);
      });
      wrap.appendChild(hist);
    }
    document.body.appendChild(wrap);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
