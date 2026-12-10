import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap flex min-h-[80svh] flex-col justify-center pt-32">
      <p className="eyebrow mb-8 text-mute">404</p>
      <h1 className="headline max-w-[14ch]">This door does not open.</h1>
      <Link href="/" className="arrow-link mt-12 self-start text-[15px]">
        Back to the house <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
