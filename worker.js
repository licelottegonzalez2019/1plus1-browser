
const HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>1+1 Browser</title>
  <style>
    body {
      background:#0b1120;
      color:white;
      font-family:Arial,sans-serif;
      display:grid;
      place-items:center;
      min-height:100vh;
      margin:0;
    }
    main {
      text-align:center;
      padding:30px;
      background:#17243a;
      border-radius:18px;
      max-width:450px;
    }
    h1 { color:#60a5fa; }
    a { color:#93c5fd; }
  </style>
</head>
<body>
  <main>
    <h1>1+1 Browser</h1>
    <p>Servidor funcionando correctamente.</p>
    <p>Estado: <strong>Activo</strong></p>
    <a href="https://chatgpt.com">Abrir ChatGPT</a>
  </main>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);

    const headers = {
      "Content-Type": "text/html; charset=UTF-8",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'unsafe-inline';"
    };

    if (url.pathname === "/health") {
      return Response.json({
        name: "1+1 Browser",
        status: "online",
        version: "1.0.0"
      });
    }

    if (url.pathname === "/") {
      return new Response(HTML, {
        status: 200,
        headers
      });
    }

    return new Response("404 - Página no encontrada", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=UTF-8"
      }
    });
  }
};
