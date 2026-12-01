const bar = "animate-pulse rounded-button bg-line motion-reduce:animate-none";

/** Mirrors the discovery layout so nothing jumps when the data arrives. */
export function DiscoverySkeleton() {
  return (
    <main aria-busy className="mx-auto grid max-w-[1280px] gap-6 px-4 py-8 sm:px-6 md:py-12 lg:px-12">
      <div>
        <div className={`${bar} mb-3 h-3 w-28`} />
        <div className={`${bar} h-8 w-64 max-w-full`} />
      </div>
      <div className="grid gap-4 rounded-card bg-surface p-4 shadow-card md:grid-cols-[1.3fr_1fr_0.9fr]">
        <div className={`${bar} h-36`} />
        <div className={`${bar} h-36`} />
        <div className={`${bar} h-36`} />
      </div>
      <div className="grid gap-3">
        <div className={`${bar} h-11`} />
        <div className="flex flex-wrap gap-2">
          {[40, 40, 32, 72].map((width, i) => (
            <div key={i} className={`${bar} h-9`} style={{ width: `${width * 4}px` }} />
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="grid gap-4 rounded-card bg-surface p-4 shadow-card">
            <div className="flex items-center gap-3">
              <div className={`${bar} size-11`} />
              <div className="grid flex-1 gap-2">
                <div className={`${bar} h-4 w-2/3`} />
                <div className={`${bar} h-3 w-1/2`} />
              </div>
            </div>
            <div className="grid gap-2">
              <div className={`${bar} h-3`} />
              <div className={`${bar} h-3 w-5/6`} />
              <div className={`${bar} h-3 w-4/6`} />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
