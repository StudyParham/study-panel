// همگام‌سازی با Supabase از طریق REST (بدون کتابخانه خارجی)
// کل داده پنل (فرمت بک‌آپ JSON) در یک ردیف از جدول panel_data با id=1 ذخیره می‌شود.
(function () {
  var cfg = window.PANEL_CONFIG || {};
  var url = (cfg.SUPABASE_URL || "").replace(/\/+$/, "");
  var key = cfg.SUPABASE_ANON_KEY || "";
  var configured = /^https:\/\/.+\.supabase\.co$/.test(url) && key.length > 20 && key !== "SUPABASE_ANON_KEY";
  var timer = null, pending = null, saving = false;

  function headers(extra) {
    var h = { "apikey": key, "Authorization": "Bearer " + key };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }

  // خواندن داده از سرور؛ null یعنی ردیفی نیست یا تنظیم نشده؛ خطا throw می‌شود
  function load() {
    if (!configured) return Promise.resolve(null);
    return fetch(url + "/rest/v1/panel_data?id=eq.1&select=data", { headers: headers() })
      .then(function (r) {
        if (!r.ok) throw new Error("supabase load " + r.status);
        return r.json();
      })
      .then(function (rows) {
        return rows && rows.length && rows[0].data ? rows[0].data : null;
      });
  }

  function push(data) {
    return fetch(url + "/rest/v1/panel_data", {
      method: "POST",
      headers: headers({ "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify([{ id: 1, data: data, updated_at: new Date().toISOString() }])
    }).then(function (r) {
      if (!r.ok) throw new Error("supabase save " + r.status);
    });
  }

  // ذخیره با تأخیر کوتاه؛ چند تغییر پشت سر هم یک درخواست می‌شود
  function save(data) {
    if (!configured || !data) return;
    pending = data;
    clearTimeout(timer);
    timer = setTimeout(flush, 800);
  }

  function flush() {
    if (!pending || saving) return;
    var data = pending; pending = null; saving = true;
    push(data).catch(function (e) {
      console.warn("PanelSync:", e);
      pending = pending || data; // برای تلاش بعدی نگه دار
    }).then(function () {
      saving = false;
      if (pending) { clearTimeout(timer); timer = setTimeout(flush, 3000); }
    });
  }

  window.addEventListener("online", flush);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && pending) { clearTimeout(timer); flush(); }
  });

  window.PanelSync = { configured: configured, load: load, save: save };
})();
