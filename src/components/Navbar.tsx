export function Navbar({ onOrderClick }: { onOrderClick: () => void }) {
  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-red-400 transition-colors"
        >
          FF Diamonds Store
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
          <a
            href="#packages"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Packages
          </a>
          <a
            href="#how-it-works"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <a
            href="#track-order"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Track Order
          </a>
          <a
            href="#payment-methods"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Payment
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOrderClick}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            Buy Diamonds
          </button>
        </div>
      </div>
    </header>
  );
}
