import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <section className="relative isolate flex min-h-[70vh] items-center justify-center overflow-hidden px-5 py-20 text-center">
      <div className="absolute -z-10 size-96 rounded-full bg-blue-500/10 blur-[100px]" />
      <div className="max-w-xl">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl border border-blue-400/20 bg-blue-400/10 text-blue-300">
          <Compass size={28} aria-hidden="true" />
        </span>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.24em] text-blue-400">
          Error 404
        </p>
        <h1 className="mt-3 text-5xl font-bold tracking-tight text-white sm:text-6xl">
          Page not found.
        </h1>
        <p className="mt-5 leading-7 text-slate-400">
          The page you&apos;re looking for may have moved or no longer exists. Let&apos;s get you
          back to the portfolio.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-blue-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Back to home
        </Link>
      </div>
    </section>
  )
}

export default NotFound