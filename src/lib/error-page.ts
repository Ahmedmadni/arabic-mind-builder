export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>Brainy — تعذر تحميل الصفحة</title>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <meta name="theme-color" content="#050b14" />
    <style>
      body { font: 16px/1.8 system-ui,sans-serif; background:#050b14; color:#e8f1ee; display:grid; place-items:center; min-height:100dvh; margin:0; padding:1.5rem; box-sizing:border-box; }
      main { max-width:28rem; width:100%; text-align:center; padding:1.5rem; }
      h1 { font-size:1.5rem; color:#2fd4bf; }
      button,a { padding:.7rem 1rem; border-radius:.8rem; font:inherit; cursor:pointer; text-decoration:none; border:1px solid #2fd4bf; display:inline-block; margin:.3rem; }
      button {background:#2fd4bf;color:#050b14}a{color:#2fd4bf}
    </style>
  </head>
  <body><main>
    <h1>تعذر تحميل Brainy</h1>
    <p>حدث خطأ غير متوقع. جرّب تحديث الصفحة أو العودة للرئيسية.</p>
    <button onclick="location.reload()">إعادة المحاولة</button>
    <a href="/">العودة للرئيسية</a>
  </main></body>
</html>`;
}
