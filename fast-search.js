// وحدة البحث السريع المشتركة لصفحات مِشكاة: عامل خلفي واحد يبحث في
// فهرس مضغوط مبني مرة واحدة، مع شريط تقدم وزر إلغاء يظهران أثناء
// العمل، وتخزين دائم داخل العامل (Cache Storage) فلا يُعاد تحميل
// الفهرس ولا تحليله مع كل بحث أو عند الانتقال بين الصفحات.
(function (global) {
  "use strict";
  var VERSION = "20261226-fast1";
  var scriptUrl = (document.currentScript && document.currentScript.src) ||
    new URL("fast-search.js", location.href).href;
  var rootUrl = new URL(".", scriptUrl).href;
  var worker = null;
  var nextId = 1;
  var pending = new Map();   // id -> {resolve, reject, channel}
  var byChannel = new Map(); // channel -> id
  var ui = null;

  function ensureUi() {
    if (ui || !document.body) return ui;
    var host = document.createElement("div");
    host.id = "mishkat-fast-search-progress";
    host.setAttribute("dir", "rtl");
    host.style.cssText = [
      "position:fixed", "inset-inline:12px", "bottom:12px", "z-index:9999",
      "max-width:520px", "margin-inline:auto", "padding:10px 14px",
      "border-radius:14px", "border:1px solid #806b43",
      "background:rgba(16,26,19,.96)", "color:#f0e6cc",
      "font:14px/1.7 inherit", "box-shadow:0 12px 34px rgba(0,0,0,.45)",
      "display:none"
    ].join(";");
    var label = document.createElement("div");
    label.style.cssText = "display:flex;justify-content:space-between;gap:10px;align-items:center";
    var text = document.createElement("span");
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "إلغاء البحث";
    cancel.style.cssText = [
      "border:1px solid #a33", "background:#3a1717", "color:#ffd9d9",
      "border-radius:999px", "padding:2px 14px", "cursor:pointer", "font:inherit"
    ].join(";");
    var track = document.createElement("div");
    track.style.cssText = "height:8px;border-radius:999px;background:#26352a;overflow:hidden;margin-top:6px";
    var bar = document.createElement("div");
    bar.style.cssText = "height:100%;width:0%;background:linear-gradient(90deg,#b98a2f,#e6cb91);transition:width .18s";
    track.append(bar);
    label.append(text, cancel);
    host.append(label, track);
    document.body.append(host);
    ui = { host: host, text: text, bar: bar, cancel: cancel, activeId: null };
    cancel.addEventListener("click", function () {
      if (ui.activeId !== null) cancelOperation(ui.activeId);
    });
    return ui;
  }

  function showProgress(id, done, total, label) {
    var box = ensureUi();
    if (!box) return;
    box.activeId = id;
    box.host.style.display = "block";
    var percent = total > 0 ? Math.min(100, Math.round(done / total * 100)) : 0;
    box.text.textContent = (label || "جارٍ البحث…") +
      (total > 1 ? " " + percent + "٪" : "");
    box.bar.style.width = (total > 1 ? percent : 12) + "%";
  }

  function hideProgress(id) {
    if (ui && ui.activeId === id) {
      ui.activeId = null;
      ui.host.style.display = "none";
    }
  }

  function ensureWorker() {
    if (worker) return worker;
    worker = new Worker(new URL("search-worker.js?v=" + VERSION, rootUrl).href);
    worker.postMessage({ type: "init", rootUrl: rootUrl });
    worker.onmessage = function (event) {
      var msg = event.data || {};
      if (msg.type === "progress") {
        showProgress(msg.id, msg.done, msg.total, msg.label);
        var entry = pending.get(msg.id);
        if (entry && entry.onProgress) entry.onProgress(msg);
        return;
      }
      var item = pending.get(msg.id);
      if (!item) return;
      pending.delete(msg.id);
      if (byChannel.get(item.channel) === msg.id) byChannel.delete(item.channel);
      hideProgress(msg.id);
      if (msg.type === "result") item.resolve(msg.result);
      else {
        var error = new Error(msg.message || "تعذر إكمال البحث");
        error.name = msg.name || "Error";
        item.reject(error);
      }
    };
    worker.onerror = function () {
      for (var entry of pending.values()) {
        entry.reject(new Error("تعذر تشغيل عامل البحث الخلفي"));
      }
      pending.clear();
      byChannel.clear();
      if (ui) { ui.activeId = null; ui.host.style.display = "none"; }
      worker = null;
    };
    return worker;
  }

  function cancelOperation(id) {
    if (worker) worker.postMessage({ type: "cancel", id: id });
  }

  function run(op, options, runOptions) {
    runOptions = runOptions || {};
    var channel = runOptions.channel || op;
    // بحث جديد في القناة نفسها يلغي السابق حتى لا تتراكم البحوث على الجوال.
    if (byChannel.has(channel)) cancelOperation(byChannel.get(channel));
    var id = nextId++;
    byChannel.set(channel, id);
    showProgress(id, 0, 1, runOptions.label || "جارٍ البحث في الفهرس المضغوط…");
    return new Promise(function (resolve, reject) {
      pending.set(id, {
        resolve: resolve, reject: reject, channel: channel,
        onProgress: runOptions.onProgress
      });
      ensureWorker().postMessage({ type: "run", id: id, op: op, options: options || {} });
    });
  }

  global.MishkatFastSearch = {
    version: VERSION,
    searchSunnah: function (options, runOptions) {
      return run("searchSunnah", options, runOptions);
    },
    searchQuran: function (options, runOptions) {
      return run("searchQuran", options, runOptions);
    },
    loadBook: function (bookId, runOptions) {
      var options = typeof bookId === "object" ? bookId : { bookId: bookId };
      return run("loadBook", options, runOptions)
        .then(function (result) { return result.rows; });
    },
    getRecord: function (bookId, number, runOptions) {
      return run("getRecord", { bookId: bookId, number: number }, runOptions);
    },
    similar: function (options, runOptions) {
      return run("similar", options, runOptions);
    },
    cancel: function (channel) {
      if (byChannel.has(channel)) cancelOperation(byChannel.get(channel));
    }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
