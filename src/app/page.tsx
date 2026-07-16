export default function Home() {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-cream text-charcoal">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,rgba(233,213,143,0.32),transparent_32%),radial-gradient(circle_at_85%_75%,rgba(216,180,166,0.24),transparent_28%)]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-24 top-1/3 -z-10 size-64 rounded-full border border-matcha/10 sm:size-80"
      />
      <div
        aria-hidden="true"
        className="absolute -right-20 top-16 -z-10 size-48 rounded-full bg-butter/20 sm:size-64"
      />

      <main className="flex flex-1 items-center justify-center px-6 py-16 sm:px-10 sm:py-24">
        <section
          aria-labelledby="matchamon-title"
          className="mx-auto w-full max-w-4xl text-center"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-8 flex items-center justify-center gap-3 sm:mb-10"
          >
            <span className="h-px w-10 bg-matcha/30 sm:w-14" />
            <span className="size-2.5 rotate-45 rounded-[70%_30%_70%_30%] bg-matcha" />
            <span className="h-px w-10 bg-matcha/30 sm:w-14" />
          </div>

          <p className="mb-5 text-[0.68rem] font-semibold tracking-[0.28em] text-matcha-deep uppercase sm:text-xs sm:tracking-[0.34em]">
            A quiet watch over principal matcha
          </p>
          <h1
            id="matchamon-title"
            className="font-display text-[clamp(3rem,15vw,9.5rem)] leading-[0.82] font-semibold tracking-[-0.055em] text-matcha-deep"
          >
            MatchaMon
          </h1>
          <p className="mx-auto mt-8 max-w-xl text-base leading-7 font-medium text-muted sm:mt-10 sm:text-lg sm:leading-8">
            Marukyu Koyamaen restock tracking and alerts
          </p>
        </section>
      </main>

      <footer className="px-6 pb-7 text-center sm:px-10 sm:pb-9">
        <p className="mx-auto max-w-2xl text-xs leading-5 text-muted sm:text-sm sm:leading-6">
          MatchaMon is an independent project and is not affiliated with or
          endorsed by Marukyu Koyamaen.
        </p>
      </footer>
    </div>
  );
}
