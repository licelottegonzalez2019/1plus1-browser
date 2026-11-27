
const encoder = new TextEncoder();

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(value)
  );

  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function validSession(request, secret) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)session=([^;]+)/);

  if (!match) return false;

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  const [expiry, signature] = parts;

  if (!/^\d+$/.test(expiry)) return false;
  if (Number(expiry) < Date.now()) return false;

  const expected = await sign(expiry, secret);

  return signature === expected;
}

function page(title, content) {
  return new Response(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box}
body{
margin:0;min-height:100vh;display:grid;place-items:center;
background:#0b1120;color:white;font-family:Arial,sans-serif;
padding:20px
}
main{
width:100%;max-width:420px;padding:35px;
background:#17243a;border:1px solid #33445e;
border-radius:18px;text-align:center
}
h1{color:#60a5fa}
input,button{
width:100%;padding:14px;margin-top:12px;
border-radius:9px;font-size:16px
}
input{background:#0b1120;border:1px solid #33445e;color:white}
button{background:#2563eb;color:white;border:0;cursor:pointer}
a{color:#93c5fd}
</style>
</head>
<body><main>${content}</main></body>
</html>`, {
    headers: {
      "Content-Type": "text/html;charset=UTF-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (!env.PASSWORD || !env.SESSION_SECRET) {
      return new Response("Faltan los secretos de configuración", {
        status: 500
      });
    }

    if (url.pathname === "/login" && request.method === "GET") {
      return page("Acceso - 1+1 Browser", `
        <h1>1+1 Browser</h1>
        <p>Introduce tu contraseña para continuar.</p>
        <form action="/login" method="POST">
          <input type="password" name="password"
            placeholder="Contraseña" required>
          <button type="submit">Entrar</button>
        </form>
      `);
    }

    if (url.pathname === "/login" && request.method === "POST") {
      const form = await request.formData();
      const password = form.get("password");

      if (typeof password !== "string" ||
          password.length > 256 ||
          password !== env.PASSWORD) {
        return page("Error", `
          <h1>Contraseña incorrecta</h1>
          <a href="/login">Volver a intentar</a>
        `);
      }

      const expiry = String(Date.now() + 8 * 60 * 60 * 1000);
      const signature = await sign(expiry, env.SESSION_SECRET);

      return new Response(null, {
        status: 303,
        headers: {
          "Location": "/",
          "Set-Cookie":
            `session=${expiry}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
        }
      });
    }

    if (url.pathname === "/logout") {
      return new Response(null, {
        status: 303,
        headers: {
          "Location": "/login",
          "Set-Cookie":
            "session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
        }
      });
    }

    if (!(await validSession(request, env.SESSION_SECRET))) {
      return Response.redirect(
        new URL("/login", url.origin).href,
        303
      );
    }

    if (url.pathname === "/health") {
      return Response.json({
        name: "1+1 Browser",
        status: "online"
      });
    }

    if (url.pathname === "/") {
      return page("1+1 Browser", `
        <h1>1+1 Browser</h1>
        <p>Has iniciado sesión correctamente.</p>
        <p><a href="https://chatgpt.com">Abrir ChatGPT</a></p>
        <p><a href="/logout">Cerrar sesión</a></p>
      `);
    }

    return new Response("404 - No encontrado", {
      status: 404
    });
  }
};
      
