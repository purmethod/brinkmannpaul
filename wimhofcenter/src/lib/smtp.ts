/**
 * The house's own mail sender: plain SMTP, no service in between. Any mailbox works (the one of
 * hello@wimhofcenter.com, for example), set in two variables:
 *
 *   SMTP_URL   smtps://user:password@smtp.example.com:465   TLS from the first byte
 *              smtp://user:password@smtp.example.com:587    upgraded with STARTTLS (required)
 *   MAIL_FROM  Wim Hof Center <hello@wimhofcenter.com>      (default: the SMTP user)
 *
 * Characters such as @ in the user or password are written %40 in the URL.
 * Plain TypeScript, so the tests talk to a server of their own: node --test tests/
 */
import { randomUUID } from "node:crypto";
import net from "node:net";
import tls from "node:tls";

export type SmtpConfig = {
  secure: boolean;
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  /** a certificate to trust besides the usual ones (tests) */
  ca?: string;
};

export type OutgoingMail = { id: string; to: string; subject: string; body: string };
export type Delivery = { id: string; ok: boolean; error: string | null };

export function smtpConfig(url = process.env.SMTP_URL, from = process.env.MAIL_FROM): SmtpConfig | null {
  if (!url) return null;
  const u = new URL(url);
  if (u.protocol !== "smtps:" && u.protocol !== "smtp:") throw new Error("SMTP_URL starts with smtps:// or smtp://");
  const secure = u.protocol === "smtps:";
  const user = decodeURIComponent(u.username);
  const sender = (from || user).trim();
  if (!address(sender)) throw new Error("MAIL_FROM needs an address: Name <hello@example.com>");
  return { secure, host: u.hostname, port: Number(u.port) || (secure ? 465 : 587), user, pass: decodeURIComponent(u.password), from: sender };
}

/** The bare address in "Name <a@b>" or "a@b". */
function address(value: string): string | null {
  const m = /<([^<>\s]+@[^<>\s]+)>\s*$/.exec(value) ?? /^\s*([^<>\s]+@[^<>\s]+)\s*$/.exec(value);
  return m ? m[1] : null;
}

const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ").trim();

/** A header value in UTF-8 when it is not plain ASCII (RFC 2047). */
function headerText(value: string): string {
  const v = oneLine(value);
  return /^[\x20-\x7e]*$/.test(v) ? v : `=?UTF-8?B?${Buffer.from(v, "utf8").toString("base64")}?=`;
}

function fromHeader(from: string): string {
  const addr = address(from)!;
  const name = from.slice(0, from.lastIndexOf("<")).trim().replace(/^"|"$/g, "");
  return name ? `${headerText(name)} <${addr}>` : addr;
}

/** The whole message, ready for DATA: text in base64, so no line is too long and no dot needs care. */
export function buildMessage(from: string, mail: OutgoingMail, date = new Date()): string {
  const domain = address(from)!.split("@")[1];
  const body = Buffer.from(mail.body.replace(/\r?\n/g, "\r\n"), "utf8").toString("base64").replace(/.{76}/g, "$&\r\n");
  return [
    `From: ${fromHeader(from)}`,
    `To: ${oneLine(mail.to)}`,
    `Subject: ${headerText(mail.subject)}`,
    `Date: ${date.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    body,
  ].join("\r\n");
}

type Reply = { code: number; text: string };

/** Reads the server's replies line by line; a reply ends with "250 " (not "250-"). */
class Session {
  private socket: net.Socket;
  private buffer = "";
  private lines: string[] = [];
  private replies: Reply[] = [];
  private waiting: { resolve: (r: Reply) => void; reject: (e: Error) => void } | null = null;
  private failure: Error | null = null;

  constructor(socket: net.Socket) {
    this.socket = socket;
    this.attach(socket);
  }

  attach(socket: net.Socket) {
    this.socket = socket;
    socket.setEncoding("utf8");
    socket.setTimeout(20_000);
    socket.on("data", (chunk: string) => this.read(chunk));
    socket.on("timeout", () => this.fail(new Error("The mail server did not answer in time.")));
    socket.on("error", (e) => this.fail(e));
    socket.on("close", () => this.fail(new Error("The mail server closed the connection.")));
  }

  /** Stops listening to the plain socket before TLS takes it over. */
  detach(): net.Socket {
    this.socket.removeAllListeners("data");
    this.socket.removeAllListeners("timeout");
    this.socket.removeAllListeners("error");
    this.socket.removeAllListeners("close");
    this.socket.setTimeout(0);
    return this.socket;
  }

  private fail(error: Error) {
    this.failure ??= error;
    const w = this.waiting;
    this.waiting = null;
    w?.reject(this.failure);
  }

  private read(chunk: string) {
    this.buffer += chunk;
    let at: number;
    while ((at = this.buffer.indexOf("\n")) >= 0) {
      const line = this.buffer.slice(0, at).replace(/\r$/, "");
      this.buffer = this.buffer.slice(at + 1);
      this.lines.push(line);
      if (/^\d{3}(?: |$)/.test(line)) {
        const reply = { code: Number(line.slice(0, 3)), text: this.lines.map((l) => l.slice(4)).join("\n") };
        this.lines = [];
        const w = this.waiting;
        this.waiting = null;
        if (w) w.resolve(reply);
        else this.replies.push(reply);
      }
    }
  }

  reply(): Promise<Reply> {
    const ready = this.replies.shift();
    if (ready) return Promise.resolve(ready);
    if (this.failure) return Promise.reject(this.failure);
    return new Promise((resolve, reject) => (this.waiting = { resolve, reject }));
  }

  /** Sends a line and waits for a reply with one of the expected codes. */
  async command(line: string | null, expect: number[], shown = line): Promise<Reply> {
    const answer = this.reply();
    if (line !== null) this.socket.write(`${line}\r\n`);
    const r = await answer;
    if (!expect.includes(r.code)) throw new SmtpError(`${shown ?? "connect"}: ${r.code} ${r.text}`.slice(0, 300), r.code);
    return r;
  }

  write(data: string) {
    this.socket.write(data);
  }

  close() {
    this.detach().destroy();
  }
}

class SmtpError extends Error {
  code: number;
  constructor(message: string, code: number) {
    super(message);
    this.code = code;
  }
}

function connect(c: SmtpConfig): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = c.secure
      ? tls.connect({ host: c.host, port: c.port, servername: net.isIP(c.host) ? undefined : c.host, ca: c.ca ? [...tls.rootCertificates, c.ca] : undefined })
      : net.connect({ host: c.host, port: c.port });
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("The mail server did not answer in time."));
    }, 20_000);
    socket.once(c.secure ? "secureConnect" : "connect", () => {
      clearTimeout(timer);
      socket.removeAllListeners("error");
      resolve(socket);
    });
    socket.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}

function upgrade(socket: net.Socket, c: SmtpConfig): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const secure = tls.connect({ socket, servername: net.isIP(c.host) ? undefined : c.host, ca: c.ca ? [...tls.rootCertificates, c.ca] : undefined });
    secure.once("secureConnect", () => {
      secure.removeAllListeners("error");
      resolve(secure);
    });
    secure.once("error", reject);
  });
}

const isLoopback = (host: string) => host === "localhost" || host === "127.0.0.1" || host === "::1";

/**
 * Sends the mails over one connection. A mail the server refuses is reported and the rest go on;
 * when the connection itself fails, every mail not yet sent is reported with the reason.
 */
export async function deliver(c: SmtpConfig, mails: OutgoingMail[]): Promise<Delivery[]> {
  const results: Delivery[] = [];
  if (!mails.length) return results;
  const helo = address(c.from)!.split("@")[1];
  let session: Session | null = null;
  try {
    session = new Session(await connect(c));
    await session.command(null, [220]);
    let ehlo = await session.command(`EHLO ${helo}`, [250]);
    if (!c.secure) {
      if (/^STARTTLS\b/im.test(ehlo.text)) {
        await session.command("STARTTLS", [220]);
        session.attach(await upgrade(session.detach(), c));
        ehlo = await session.command(`EHLO ${helo}`, [250]);
      } else if (!isLoopback(c.host)) {
        throw new Error("The mail server offers no encryption (STARTTLS). Use smtps:// and port 465.");
      }
    }
    if (c.user) {
      const auth = /^AUTH[ =](.*)$/im.exec(ehlo.text)?.[1].toUpperCase().split(/\s+/) ?? [];
      if (auth.includes("PLAIN") || !auth.includes("LOGIN")) {
        const token = Buffer.from(`\0${c.user}\0${c.pass}`, "utf8").toString("base64");
        await session.command(`AUTH PLAIN ${token}`, [235], "AUTH PLAIN");
      } else {
        await session.command("AUTH LOGIN", [334]);
        await session.command(Buffer.from(c.user, "utf8").toString("base64"), [334], "AUTH LOGIN user");
        await session.command(Buffer.from(c.pass, "utf8").toString("base64"), [235], "AUTH LOGIN password");
      }
    }
    const from = address(c.from)!;
    for (const mail of mails) {
      try {
        const to = address(mail.to);
        if (!to) throw new Error(`Not an address: ${mail.to}`);
        await session.command(`MAIL FROM:<${from}>`, [250]);
        await session.command(`RCPT TO:<${to}>`, [250, 251]);
        await session.command("DATA", [354]);
        session.write(`${buildMessage(c.from, mail)}\r\n.\r\n`);
        await session.command(null, [250], "DATA");
        results.push({ id: mail.id, ok: true, error: null });
      } catch (error) {
        if (!(error instanceof SmtpError) && !(error instanceof Error && error.message.startsWith("Not an address"))) throw error;
        results.push({ id: mail.id, ok: false, error: error.message });
        await session.command("RSET", [250]);
      }
    }
    await session.command("QUIT", [221]).catch(() => undefined);
  } catch (error) {
    const reason = (error instanceof Error ? error.message : String(error)).slice(0, 300);
    for (const mail of mails) if (!results.some((r) => r.id === mail.id)) results.push({ id: mail.id, ok: false, error: reason });
  } finally {
    session?.close();
  }
  return results;
}
