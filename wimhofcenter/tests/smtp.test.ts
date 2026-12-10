/**
 * The mail sender against a small mail server of the test's own: TLS from the start, STARTTLS,
 * both ways of logging in, a refused address and a wrong password.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { buildMessage, deliver, smtpConfig, type SmtpConfig } from "../src/lib/smtp.ts";

let dir = "";
let key = "";
let cert = "";

before(() => {
  dir = mkdtempSync(join(tmpdir(), "smtp-test-"));
  execFileSync("openssl", [
    "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost", "-keyout", join(dir, "key.pem"), "-out", join(dir, "cert.pem"),
  ], { stdio: "ignore" });
  key = readFileSync(join(dir, "key.pem"), "utf8");
  cert = readFileSync(join(dir, "cert.pem"), "utf8");
});
after(() => rmSync(dir, { recursive: true, force: true }));

type Received = { from: string; to: string; data: string; secure: boolean; user: string };

/** A mail server that speaks just enough SMTP. */
async function server(opts: { implicitTls?: boolean; starttls?: boolean; auth: "PLAIN" | "LOGIN"; refuse?: string; password?: string }) {
  const received: Received[] = [];
  const handle = (socket: net.Socket, secure: boolean, greet = true) => {
    let buffer = "";
    let mode: "cmd" | "data" | "login-user" | "login-pass" = "cmd";
    let mail: Partial<Received> = {};
    let user = "";
    let loginUser = "";
    const send = (line: string) => socket.write(`${line}\r\n`);
    socket.setEncoding("utf8");
    const onData = (chunk: string) => {
      buffer += chunk;
      for (;;) {
        if (mode === "data") {
          const end = buffer.indexOf("\r\n.\r\n");
          if (end < 0) return;
          received.push({ ...(mail as Received), data: buffer.slice(0, end), secure, user });
          buffer = buffer.slice(end + 5);
          mode = "cmd";
          send("250 queued");
          continue;
        }
        const at = buffer.indexOf("\r\n");
        if (at < 0) return;
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + 2);
        if (mode === "login-user") {
          loginUser = Buffer.from(line, "base64").toString();
          mode = "login-pass";
          send("334 UGFzc3dvcmQ6");
          continue;
        }
        if (mode === "login-pass") {
          mode = "cmd";
          if (Buffer.from(line, "base64").toString() === (opts.password ?? "secret")) {
            user = loginUser;
            send("235 ok");
          } else send("535 wrong");
          continue;
        }
        const [verb] = line.split(" ");
        switch (verb.toUpperCase()) {
          case "EHLO":
            send("250-mail.test");
            if (opts.starttls && !secure) send("250-STARTTLS");
            send(`250 AUTH ${opts.auth}`);
            break;
          case "STARTTLS":
            send("220 go");
            socket.removeListener("data", onData);
            handle(new tls.TLSSocket(socket, { isServer: true, key, cert }), true, false);
            return;
          case "AUTH": {
            const [, how, token] = line.split(" ");
            if (how === "PLAIN") {
              const [, u, p] = Buffer.from(token, "base64").toString().split("\0");
              if (p === (opts.password ?? "secret")) {
                user = u;
                send("235 ok");
              } else send("535 wrong");
            } else {
              mode = "login-user";
              send("334 VXNlcm5hbWU6");
            }
            break;
          }
          case "MAIL":
            if (!user) {
              send("530 log in first");
              break;
            }
            mail = { from: line.slice(10) };
            send("250 ok");
            break;
          case "RCPT":
            if (opts.refuse && line.includes(opts.refuse)) send("550 no such mailbox");
            else {
              mail.to = line.slice(8);
              send("250 ok");
            }
            break;
          case "DATA":
            mode = "data";
            send("354 go on");
            break;
          case "RSET":
            mail = {};
            send("250 ok");
            break;
          case "QUIT":
            send("221 bye");
            socket.end();
            break;
          default:
            send("502 ?");
        }
      }
    };
    socket.on("data", onData);
    socket.on("error", () => undefined);
    if (greet) send("220 mail.test ready");
  };
  const srv = opts.implicitTls
    ? tls.createServer({ key, cert }, (s) => handle(s, true))
    : net.createServer((s) => handle(s, false));
  await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const port = (srv.address() as net.AddressInfo).port;
  return { port, received, close: () => new Promise((r) => srv.close(r)) };
}

const mails = [
  { id: "1", to: "anna@example.com", subject: "17 participants for 8–11 April. Who leads?", body: "Hello Anna,\n\nthe weekend is full.\n.\nhttps://wimhofcenter.com/dashboard" },
  { id: "2", to: "piet@example.com", subject: "Your place", body: "Hello Piet." },
];

function decode(data: string) {
  const [head, body] = data.split("\r\n\r\n");
  const subject = /^Subject: (.*)$/m.exec(head)![1];
  const b = /^=\?UTF-8\?B\?(.*)\?=$/.exec(subject);
  return { head, subject: b ? Buffer.from(b[1], "base64").toString() : subject, body: Buffer.from(body.replace(/\r\n/g, ""), "base64").toString() };
}

const config = (port: number, over: Partial<SmtpConfig> = {}): SmtpConfig => ({
  secure: false, host: "localhost", port, user: "house@example.com", pass: "secret", from: "Wim Hof Center <hello@wimhofcenter.com>", ca: cert, ...over,
});

test("TLS from the start, AUTH PLAIN: both mails arrive as written", async () => {
  const s = await server({ implicitTls: true, auth: "PLAIN" });
  const out = await deliver(config(s.port, { secure: true }), mails);
  await s.close();
  assert.deepEqual(out, [{ id: "1", ok: true, error: null }, { id: "2", ok: true, error: null }]);
  assert.equal(s.received.length, 2);
  assert.ok(s.received.every((r) => r.secure && r.user === "house@example.com" && r.from === "<hello@wimhofcenter.com>"));
  const first = decode(s.received[0].data);
  assert.equal(first.subject, mails[0].subject);
  assert.equal(first.body, mails[0].body.replace(/\n/g, "\r\n"));
  assert.match(first.head, /^From: Wim Hof Center <hello@wimhofcenter.com>$/m);
  assert.match(first.head, /^Message-ID: <[0-9a-f-]+@wimhofcenter.com>$/m);
});

test("STARTTLS and AUTH LOGIN: logged in only after the upgrade", async () => {
  const s = await server({ starttls: true, auth: "LOGIN" });
  const out = await deliver(config(s.port), mails);
  await s.close();
  assert.deepEqual(out.map((r) => r.error), [null, null]);
  assert.ok(out.every((r) => r.ok));
  assert.ok(s.received.every((r) => r.secure && r.user === "house@example.com"));
});

test("a refused address is reported, the other mail still goes", async () => {
  const s = await server({ implicitTls: true, auth: "PLAIN", refuse: "anna@" });
  const out = await deliver(config(s.port, { secure: true }), mails);
  await s.close();
  assert.equal(out[0].ok, false);
  assert.match(out[0].error!, /RCPT TO:<anna@example.com>: 550 no such mailbox/);
  assert.deepEqual(out[1], { id: "2", ok: true, error: null });
});

test("a wrong password: nothing goes, every mail says why, the password is not in the reason", async () => {
  const s = await server({ implicitTls: true, auth: "PLAIN", password: "other" });
  const out = await deliver(config(s.port, { secure: true }), mails);
  await s.close();
  assert.deepEqual(out.map((r) => r.ok), [false, false]);
  assert.match(out[0].error!, /AUTH PLAIN: 535 wrong/);
  assert.equal(out[0].error!.includes(Buffer.from("\0house@example.com\0secret").toString("base64")), false);
  assert.equal(s.received.length, 0);
});

test("no mail server there: every mail says so", async () => {
  const s = await server({ auth: "PLAIN" });
  await s.close();
  const out = await deliver(config(s.port), mails);
  assert.deepEqual(out.map((r) => r.ok), [false, false]);
  assert.match(out[0].error!, /ECONNREFUSED/);
});

test("the settings: SMTP_URL with %40 in it, MAIL_FROM optional", () => {
  assert.equal(smtpConfig(""), null);
  const c = smtpConfig("smtps://hello%40wimhofcenter.com:p%40ss@smtp.example.com", undefined)!;
  assert.deepEqual(c, { secure: true, host: "smtp.example.com", port: 465, user: "hello@wimhofcenter.com", pass: "p@ss", from: "hello@wimhofcenter.com" });
  assert.equal(smtpConfig("smtp://u:p@smtp.example.com", "Wim Hof Center <hello@wimhofcenter.com>")!.port, 587);
  assert.throws(() => smtpConfig("https://smtp.example.com"), /smtps/);
  const raw = buildMessage("hello@wimhofcenter.com", { id: "x", to: "a@b.c\r\nBcc: x@y.z", subject: "Hi\r\nBcc: x@y.z", body: "x" });
  assert.equal(/^Bcc:/m.test(raw), false);
});

test("a server whose certificate cannot be checked gets nothing", async () => {
  const s = await server({ implicitTls: true, auth: "PLAIN" });
  const out = await deliver(config(s.port, { secure: true, ca: undefined }), mails);
  await s.close();
  assert.deepEqual(out.map((r) => r.ok), [false, false]);
  assert.match(out[0].error!, /self.signed/i);
  assert.equal(s.received.length, 0);
});
