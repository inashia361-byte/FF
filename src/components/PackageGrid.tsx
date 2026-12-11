import { useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import type { DiamondPackage, PackageTier } from '../types';
import { TierCrystalBadge } from './DiamondEmblem';

interface PackageGridProps {
  packages: DiamondPackage[];
  selectedPackageId: string;
  onSelectPackage: (pkg: DiamondPackage) => void;
  loading: boolean;
}

const TIER_FILTERS: { id: 'all' | PackageTier; label: string }[] = [
  { id: 'all', label: 'All Packages' },
  { id: 'starter', label: 'Starter' },
  { id: 'pro', label: 'Pro' },
  { id: 'elite', label: 'Elite' },
  { id: 'supreme', label: 'Supreme' },
];

const TIER_LABELS: Record<PackageTier, string> = {
  starter: 'Starter Tier',
  pro: 'Pro Tier',
  elite: 'Elite Tier',
  supreme: 'Supreme Tier',
};

export function PackageGrid({
  packages,
  selectedPackageId,
  onSelectPackage,
  loading,
}: PackageGridProps) {
  const [activeTier, setActiveTier] = useState<'all' | PackageTier>('all');

  const filtered =
    activeTier === 'all'
      ? packages
      : packages.filter((pkg) => pkg.tier === activeTier);

  return (
    <section id="packages" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-red-400 tracking-wide">
            Fixed PKR Catalog
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Select Diamond Package
          </h2>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-lg overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter packages by tier"
        >
          {TIER_FILTERS.map((tab) => {
            const isActive = activeTier === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTier(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl bg-[#121216] border border-zinc-800/80 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-[#121216] border border-zinc-800 p-8 text-center text-sm text-zinc-400">
          No active packages in this tier right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((pkg) => {
            const isSelected = pkg.id === selectedPackageId;
            return (
              <motion.button
                key={pkg.id}
                type="button"
                onClick={() => onSelectPackage(pkg)}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`group text-left rounded-xl p-4 sm:p-5 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'bg-[#181316] border-red-500 ring-1 ring-red-500/40'
                    : 'bg-[#121216] border-zinc-800/90 hover:border-red-700/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                    <TierCrystalBadge diamonds={pkg.diamonds} className="w-5 h-5" />
                    <span>{TIER_LABELS[pkg.tier]}</span>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums leading-none">
                      {pkg.diamonds.toLocaleString()} Diamonds
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500">
                      Fixed package · UID top-up
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-base font-bold text-red-400">
                      {pkg.pricePkr.toLocaleString()} PKR
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </section>
  );
}
