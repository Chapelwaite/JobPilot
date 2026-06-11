import { useEffect, useState } from 'react';

// Returns a debounced copy of `value` that only updates after `delay` ms
// of no changes. Useful for search inputs.
export function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handle);
  }, [value, delay]);

  return debounced;
}
