import { HUB_AIRPORTS } from '../data/seedData';
import { Flight, FlightStatus } from '../types';

interface NetworkMapProps {
  flights: Flight[];
  selectedHub: string | null;
  onSelectHub: (hubCode: string | null) => void;
}

export function NetworkMap({ flights, selectedHub, onSelectHub }: NetworkMapProps) {
  const hubMap = new Map(HUB_AIRPORTS.map((hub) => [hub.code, hub]));

  // Aggregate unique route segments
  const routes = flights.reduce<
    Array<{ key: string; from: string; to: string; worstStatus: FlightStatus; count: number }>
  >((acc, flight) => {
    const key = `${flight.origin}-${flight.destination}`;
    const existing = acc.find((item) => item.key === key);
    if (!existing) {
      acc.push({
        key,
        from: flight.origin,
        to: flight.destination,
        worstStatus: flight.status,
        count: 1,
      });
    } else {
      existing.count += 1;
      if (flight.status === FlightStatus.Cancelled) {
        existing.worstStatus = FlightStatus.Cancelled;
      } else if (
        flight.status === FlightStatus.Delayed &&
        existing.worstStatus !== FlightStatus.Cancelled
      ) {
        existing.worstStatus = FlightStatus.Delayed;
      }
    }
    return acc;
  }, []);

  const getHubDisruptionCount = (code: string) =>
    flights.filter(
      (f) =>
        (f.origin === code || f.destination === code) &&
        (f.status === FlightStatus.Delayed || f.status === FlightStatus.Cancelled)
    ).length;

  const selectedHubInfo = selectedHub ? hubMap.get(selectedHub) : undefined;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0B1320]">
            Hub Route Network
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Select a hub node to filter active flights and disrupted itineraries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#B91C1C] inline-block" aria-hidden="true" />
            Cancelled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#B45309] inline-block" aria-hidden="true" />
            Delayed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#1D4ED8] inline-block" aria-hidden="true" />
            Operating
          </span>
          {selectedHub && (
            <button
              type="button"
              onClick={() => onSelectHub(null)}
              className="text-[#1D4ED8] font-medium hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Clear filter ({selectedHub})
            </button>
          )}
        </div>
      </div>

      <div className="relative bg-[#F8FAFC]">
        <svg
          viewBox="0 0 980 430"
          className="w-full h-auto block max-h-[340px]"
          role="img"
          aria-label="Global hub route map showing operating, delayed, and cancelled flight corridors"
        >
          {/* Subtle coordinate grid */}
          <g stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 5">
            <line x1="0" y1="108" x2="980" y2="108" />
            <line x1="0" y1="215" x2="980" y2="215" />
            <line x1="0" y1="322" x2="980" y2="322" />
            <line x1="245" y1="0" x2="245" y2="430" />
            <line x1="490" y1="0" x2="490" y2="430" />
            <line x1="735" y1="0" x2="735" y2="430" />
          </g>

          {/* Stylized minimalist continent silhouettes */}
          <g fill="#E6ECF3" stroke="#D5DFE9" strokeWidth="1">
            {/* North America */}
            <path d="M90,90 L215,72 L278,108 L266,158 L238,186 L208,214 L182,232 L162,216 L130,192 L95,152 Z" />
            {/* South America */}
            <path d="M235,252 L288,262 L322,306 L300,368 L268,396 L248,354 L238,302 Z" />
            {/* Europe */}
            <path d="M428,96 L488,82 L538,94 L552,130 L526,156 L478,162 L442,150 Z" />
            {/* Africa */}
            <path d="M446,184 L518,176 L562,206 L556,262 L528,334 L486,338 L462,286 L438,236 Z" />
            {/* Asia */}
            <path d="M542,92 L695,74 L816,96 L870,138 L852,188 L818,224 L778,256 L732,276 L678,250 L626,232 L584,202 L552,158 Z" />
            {/* Maritime SE Asia */}
            <path d="M738,284 L776,280 L798,298 L774,310 L740,300 Z" />
            {/* Japan */}
            <path d="M832,158 L848,154 L852,182 L836,192 Z" />
            {/* Australia */}
            <path d="M778,334 L858,322 L898,352 L884,392 L826,396 L782,374 Z" />
          </g>

          {/* Curved flight arcs */}
          <g fill="none">
            {routes.map((route) => {
              const from = hubMap.get(route.from);
              const to = hubMap.get(route.to);
              if (!from || !to) return null;

              const midX = (from.x + to.x) / 2;
              const distance = Math.hypot(to.x - from.x, to.y - from.y);
              const midY = (from.y + to.y) / 2 - Math.min(72, distance * 0.24);
              const d = `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;

              const isHighlighted =
                !selectedHub || route.from === selectedHub || route.to === selectedHub;

              const strokeColor =
                route.worstStatus === FlightStatus.Cancelled
                  ? '#B91C1C'
                  : route.worstStatus === FlightStatus.Delayed
                  ? '#B45309'
                  : '#1D4ED8';

              return (
                <path
                  key={route.key}
                  d={d}
                  stroke={strokeColor}
                  strokeWidth={isHighlighted ? 2.1 : 1}
                  strokeOpacity={isHighlighted ? 0.85 : 0.2}
                  strokeDasharray={route.worstStatus === FlightStatus.Cancelled ? '5 4' : undefined}
                />
              );
            })}
          </g>

          {/* Hub nodes */}
          {HUB_AIRPORTS.map((hub) => {
            const disruptions = getHubDisruptionCount(hub.code);
            const isSelected = selectedHub === hub.code;
            const nodeColor =
              disruptions >= 2 ? '#B91C1C' : disruptions === 1 ? '#B45309' : '#1D4ED8';

            return (
              <g
                key={hub.code}
                transform={`translate(${hub.x}, ${hub.y})`}
                onClick={() => onSelectHub(isSelected ? null : hub.code)}
                role="button"
                tabIndex={0}
                aria-label={`${hub.city} (${hub.code}) — ${disruptions} disrupted flights`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectHub(isSelected ? null : hub.code);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {isSelected && (
                  <circle r="13" fill={nodeColor} fillOpacity="0.16" stroke={nodeColor} strokeWidth="1.5" />
                )}
                <circle r="6" fill={nodeColor} stroke="#FFFFFF" strokeWidth="2" />
                <text
                  x="0"
                  y={hub.code === 'LHR' ? -12 : hub.code === 'FRA' ? 20 : 19}
                  textAnchor="middle"
                  className="font-mono text-[11px] font-semibold fill-[#0B1320]"
                >
                  {hub.code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedHubInfo && (
        <div className="px-5 py-3 bg-[#F6F8FB] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <span>
            <strong className="text-[#0B1320]">{selectedHubInfo.city} ({selectedHubInfo.code})</strong>
            {' · '}
            {selectedHubInfo.terminalNote}
          </span>
          <span className="font-mono tabular-nums text-[#0B1320]">
            {getHubDisruptionCount(selectedHubInfo.code)} active disruption
            {getHubDisruptionCount(selectedHubInfo.code) === 1 ? '' : 's'}
          </span>
        </div>
      )}
    </div>
  );
}
