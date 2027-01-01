# Nabd «تماريني وصحتي» design (installed 2026-12-16 9:48 PM Dubai)
Source: https://nabd-training.berry-gecko-5297.chatgpt.site (downloaded copy: /workspace/nabd_training/site)
- index.template.html = the downloaded index.html, with snapshot.js + fetch shim replaced by the inline
  '<script>window.__FD=__NABD_FD__;(function(){const of=window.fetch' marker (app.js and extras.js parse the raw index.html by these markers),
  the Cloudflare challenge injector removed, and the <script src="extras.js"> tag removed (build_nabd.py inlines extras.js before </body>).
- extras.js = our previous working file (worker refresh on #sync5/#refreshBtn, no confirm, copy button top-left) + mobile CSS for the header.
  The ChatGPT version of extras.js (confirm dialog, copy button inside the tools menu) is kept at /workspace/nabd_training/extras_chatgpt_version.js.
- app.js patches: copy button kept in the header (a menu entry also triggers it); the "آخر تحديث" stamp uses 12-hour ص/م.
- Previous design: publish/nabd_prev_20261216_2141/.
