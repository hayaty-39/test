const bar = "animate-pulse rounded-button bg-line motion-reduce:animate-none";

export default function ProfileLoading() {
  return (
    <main aria-busy className="mx-auto max-w-xl px-6 py-12 md:py-20">
      <div className={`${bar} mb-6 h-10 w-32`} />
      <div className="grid gap-4 rounded-card bg-surface p-6 shadow-card">
        <div className="flex items-center gap-4">
          <div className={`${bar} size-16`} />
          <div className="grid flex-1 gap-2">
            <div className={`${bar} h-6 w-1/2`} />
            <div className={`${bar} h-4 w-1/3`} />
          </div>
        </div>
        <div className={`${bar} h-16`} />
        <div className={`${bar} h-24`} />
      </div>
    </main>
  );
}
