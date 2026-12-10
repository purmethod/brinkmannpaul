/**
 * A mail server for the tests: takes every mail on 127.0.0.1:2525 (no TLS, no login: this machine
 * only) and shows what arrived on http://127.0.0.1:2526/messages. The app runs with
 * SMTP_URL=smtp://127.0.0.1:2525 and MAIL_FROM="Wim Hof Center <hello@wimhofcenter.com>".
 *   node e2e/smtp-sink.cjs
 */
const http = require("node:http");
const net = require("node:net");

const messages = [];

function decode(data) {
  const [head, ...rest] = data.split("\r\n\r\n");
  const header = (name) => (new RegExp(`^${name}: (.*)$`, "mi").exec(head) ?? [])[1] ?? "";
  const word = (v) => v.replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b) => Buffer.from(b, "base64").toString("utf8"));
  const body = rest.join("\r\n\r\n");
  return {
    to: header("To"),
    from: word(header("From")),
    subject: word(header("Subject")),
    body: /base64/i.test(header("Content-Transfer-Encoding")) ? Buffer.from(body.replace(/\s+/g, ""), "base64").toString("utf8") : body,
  };
}

net
  .createServer((socket) => {
    let buffer = "";
    let data = false;
    let rcpt = [];
    const send = (l) => socket.write(`${l}\r\n`);
    socket.setEncoding("utf8");
    socket.on("error", () => undefined);
    socket.on("data", (chunk) => {
      buffer += chunk;
      for (;;) {
        if (data) {
          const end = buffer.indexOf("\r\n.\r\n");
          if (end < 0) return;
          messages.push({ rcpt, at: new Date().toISOString(), ...decode(buffer.slice(0, end)) });
          buffer = buffer.slice(end + 5);
          data = false;
          rcpt = [];
          send("250 queued");
          continue;
        }
        const at = buffer.indexOf("\r\n");
        if (at < 0) return;
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + 2);
        const verb = line.split(" ")[0].toUpperCase();
        if (verb === "EHLO") send("250 sink");
        else if (verb === "MAIL" || verb === "RSET") send("250 ok");
        else if (verb === "RCPT") {
          rcpt.push(line.slice(8).replace(/[<>]/g, ""));
          send("250 ok");
        } else if (verb === "DATA") {
          data = true;
          send("354 go on");
        } else if (verb === "QUIT") {
          send("221 bye");
          socket.end();
        } else send("502 ?");
      }
    });
    send("220 sink ready");
  })
  .listen(2525, "127.0.0.1", () => console.log("smtp sink on :2525, messages on http://127.0.0.1:2526/messages"));

http
  .createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(messages));
  })
  .listen(2526, "127.0.0.1");
