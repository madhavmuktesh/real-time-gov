import { useCallback, useEffect, useRef, useState } from 'react';

const PREF_KEY = 'gc_near_me';

const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) === '1';
  } catch {
    return false;
  }
};
const writePref = (on) => {
  try {
    if (on) localStorage.setItem(PREF_KEY, '1');
    else localStorage.removeItem(PREF_KEY);
  } catch {
    /* storage unavailable — the choice just isn't remembered */
  }
};

/** Great-circle distance in kilometres. */
export const distanceKm = (a, b) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

export const formatKm = (km) => (km == null ? '' : km < 1 ? `${Math.round(km * 1000)} m` : km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`);

/**
 * The citizen's approximate location, for "nearest office" sorting.
 * We only ask when they tap the button — or automatically if they agreed
 * before (remembered) or the browser already granted permission. A cached,
 * low-accuracy fix is requested so the answer arrives in about a second.
 */
export const useNearMe = ({ onLocated } = {}) => {
  const [state, setState] = useState({ status: 'idle', coords: null });
  const onLocatedRef = useRef(onLocated);
  useEffect(() => {
    onLocatedRef.current = onLocated;
  });

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setState({ status: 'unavailable', coords: null });
      return;
    }
    setState((s) => ({ ...s, status: 'locating' }));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lng: coords.longitude };
        writePref(true);
        setState({ status: 'ready', coords: here });
        onLocatedRef.current?.(here);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) writePref(false);
        setState({ status: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable', coords: null });
      },
      { enableHighAccuracy: false, maximumAge: 10 * 60 * 1000, timeout: 10000 }
    );
  }, []);

  const clear = useCallback(() => {
    writePref(false);
    setState({ status: 'idle', coords: null });
  }, []);

  // Returning visitors who already said yes get nearest-first results immediately
  useEffect(() => {
    let cancelled = false;
    const maybeAuto = (granted) => {
      if (!cancelled && (granted || readPref())) locate();
    };
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((p) => maybeAuto(p.state === 'granted'))
        .catch(() => maybeAuto(false));
    } else {
      Promise.resolve().then(() => maybeAuto(false));
    }
    return () => {
      cancelled = true;
    };
  }, [locate]);

  return { ...state, locate, clear };
};
