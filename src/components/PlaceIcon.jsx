import { Globe, MapPin } from 'lucide-react';
import { STATE_PATHS } from '../art/statePaths';
import { placeOf } from '../utils/affinityGroups';

// The outline of a US state or region, drawn like the line icons beside it.
export function ShapeIcon({ d, size = 20, className = '', strokeWidth = 1.4 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={d} fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth={strokeWidth}
        strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Where someone lives, as their state's outline ("Austin, TX" → Texas). Places
// outside the US get a globe; anything unrecognized gets a map pin.
export default function PlaceIcon({ location, size = 20, className = '' }) {
  const { state, abroad } = placeOf(location);
  if (STATE_PATHS[state]) return <ShapeIcon d={STATE_PATHS[state]} size={size} className={className} />;
  const Icon = abroad ? Globe : MapPin;
  return <Icon aria-hidden="true" className={`shrink-0 ${className}`} style={{ width: size - 2, height: size - 2 }} strokeWidth={1.75} />;
}
