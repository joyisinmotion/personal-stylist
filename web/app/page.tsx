const SEASONS = [
  { name: "Spring", swatch: ["#FF7F50", "#FFC72C", "#7CB342", "#40E0D0"] },
  { name: "Summer", swatch: ["#B0C4DE", "#C3B1E1", "#E8A0BF", "#6FA8A0"] },
  { name: "Autumn", swatch: ["#B7410E", "#E1AD01", "#708238", "#5C4033"] },
  { name: "Winter", swatch: ["#C8102E", "#4169E1", "#009B77", "#000000"] },
] as const;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-3xl flex-1 flex-col items-center gap-10 px-6 py-24 text-center">
        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium uppercase tracking-widest text-zinc-500">
            Personal Stylist
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Find your colors.
          </h1>
          <p className="max-w-md text-lg leading-7 text-zinc-600 dark:text-zinc-400">
            Snap a selfie, get a personal color analysis, and see which
            colors from your closet actually work for you.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
          {SEASONS.map((season) => (
            <div
              key={season.name}
              className="flex flex-col items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex gap-1">
                {season.swatch.map((hex) => (
                  <span
                    key={hex}
                    className="h-6 w-6 rounded-full border border-black/10"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {season.name}
              </span>
            </div>
          ))}
        </div>

        <p className="text-sm text-zinc-500">
          Web API backend is live — the color analysis engine and mobile app
          are being built out next.
        </p>
      </main>
    </div>
  );
}
