import useProfile from '@/services/features/auth/hooks/use-profile';
import { useQueryClient } from '@tanstack/react-query';
import { driver } from 'driver.js';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import updateTour from './repositories/update-tour';
import {
  CURRENT_TOUR_VERSION,
  createTourState,
  readLocalTourState,
  serverTourVersion,
  shouldAutoStart,
  shouldSyncLocalState,
  writeLocalTourState,
} from './state.mjs';
import { TOUR_STEPS } from './steps';
import { ProductTourContext } from './tour-context';

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function resolveElement(step) {
  if (typeof document === 'undefined') return null;
  const raw = step.target();
  const selectors = Array.isArray(raw) ? raw : [raw];
  for (const selector of selectors) {
    if (!selector) continue;
    const el = document.querySelector(selector);
    if (el) return el;
  }
  return null;
}

async function waitForTarget(step, timeoutMs) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (resolveElement(step)) return true;
    await sleep(100);
  }
  return false;
}

const ProductTourProvider = ({ children }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const profileQuery = useProfile({ enabled: false });
  const profile = profileQuery.data?.payload;
  const userKey = profile?.id || profile?.email || '';

  const routerRef = useRef(router);
  routerRef.current = router;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const userKeyRef = useRef(userKey);
  userKeyRef.current = userKey;

  const driverRef = useRef(null);
  const transitioningRef = useRef(false);
  const finalizingRef = useRef(false);
  const autoAttemptedForRef = useRef(null);
  const syncInFlightRef = useRef(false);

  const currentPath = useCallback(() => {
    const asPath = routerRef.current?.asPath || '/';
    return asPath.split('?')[0];
  }, []);

  const patchProfile = useCallback(
    fields => {
      queryClient.setQueryData(['profile'], old => {
        if (!old || !old.payload) return old;
        return {
          ...old,
          payload: {
            ...old.payload,
            ...fields,
          },
        };
      });
    },
    [queryClient]
  );

  const applyServerTour = useCallback(
    (payload, key) => {
      if (!payload || !key) return;
      const version = Number(payload.tour_completed_version);
      if (!Number.isFinite(version)) return;
      const status = payload.tour_status === 'skipped' ? 'skipped' : 'completed';
      patchProfile({
        tour_completed_version: Math.floor(version),
        tour_status: status,
        tour_updated_at: payload.tour_updated_at ?? null,
      });
      writeLocalTourState(key, {
        version: Math.floor(version),
        status,
        updatedAt: payload.tour_updated_at || undefined,
      });
    },
    [patchProfile]
  );

  const syncPendingLocalState = useCallback(
    async (key, localState) => {
      if (!key || !localState || syncInFlightRef.current) return;
      const serverVersion = serverTourVersion(profileRef.current);
      if (!shouldSyncLocalState(serverVersion, localState)) return;
      syncInFlightRef.current = true;
      try {
        const res = await updateTour({
          version: localState.version,
          status: localState.status,
        });
        if (res?.payload) applyServerTour(res.payload, key);
      } catch {
        /* fail-soft: local state is kept for the next attempt */
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [applyServerTour]
  );

  const persistStatus = useCallback(
    async status => {
      const key = userKeyRef.current;
      if (!key) return;
      const localState = createTourState(status);
      writeLocalTourState(key, localState);
      patchProfile({
        tour_completed_version: localState.version,
        tour_status: localState.status,
        tour_updated_at: localState.updatedAt,
      });
      try {
        const res = await updateTour({
          version: localState.version,
          status: localState.status,
        });
        if (res?.payload) applyServerTour(res.payload, key);
      } catch {
        /* fail-soft: local state already saved and will sync later */
      }
    },
    [applyServerTour, patchProfile]
  );

  const stop = useCallback(() => {
    const current = driverRef.current;
    driverRef.current = null;
    transitioningRef.current = false;
    finalizingRef.current = false;
    if (current?.isActive()) {
      try {
        current.destroy();
      } catch {
        /* ignore */
      }
    }
  }, []);

  const finalize = useCallback(
    status => {
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      const current = driverRef.current;
      driverRef.current = null;
      if (current?.isActive()) {
        try {
          current.destroy();
        } catch {
          /* ignore */
        }
      }
      void persistStatus(status);
    },
    [persistStatus]
  );

  const moveToStep = useCallback(
    async index => {
      if (transitioningRef.current) return;
      if (index < 0 || index >= TOUR_STEPS.length) {
        finalize('completed');
        return;
      }
      transitioningRef.current = true;
      try {
        const step = TOUR_STEPS[index];
        const desired = step.route ? step.route() : '';
        if (desired && desired !== currentPath()) {
          try {
            await routerRef.current.push(desired);
          } catch {
            /* navigation error: fallback popover still renders */
          }
          await sleep(50);
        }
        await waitForTarget(step, step.waitMs ?? 5000);
        await sleep(150);
        if (!driverRef.current?.isActive()) return;
        driverRef.current.moveTo(index);
      } finally {
        transitioningRef.current = false;
      }
    },
    [currentPath, finalize]
  );

  const buildDriver = useCallback(() => {
    const reducedMotion = prefersReducedMotion();
    return driver({
      steps: TOUR_STEPS.map(step => ({
        element: () => resolveElement(step) || undefined,
        popover: {
          title: step.title,
          description: step.description,
          side: typeof step.side === 'function' ? step.side() : step.side ?? 'bottom',
          align: step.align ?? 'start',
          showProgress: true,
          progressText: 'Langkah {{current}} dari {{total}}',
          nextBtnText: 'Lanjut',
          prevBtnText: 'Kembali',
          doneBtnText: 'Selesai',
        },
      })),
      showProgress: true,
      progressText: 'Langkah {{current}} dari {{total}}',
      nextBtnText: 'Lanjut',
      prevBtnText: 'Kembali',
      doneBtnText: 'Selesai',
      allowClose: true,
      overlayOpacity: 0.55,
      overlayColor: '#0f172a',
      stagePadding: 8,
      stageRadius: 14,
      smoothScroll: !reducedMotion,
      scrollIntoView: true,
      animate: !reducedMotion,
      focus: 'popover',
      allowKeyboardControl: true,
      popoverClass: 'dw-tour-popover',
      onNextClick: (_element, _step, opts) => {
        const index = opts?.index ?? opts?.state?.activeIndex ?? 0;
        if (index >= TOUR_STEPS.length - 1) {
          finalize('completed');
          return;
        }
        void moveToStep(index + 1);
      },
      onPrevClick: (_element, _step, opts) => {
        const index = opts?.index ?? opts?.state?.activeIndex ?? 0;
        if (index > 0) void moveToStep(index - 1);
      },
      onDestroyStarted: () => {
        finalize('skipped');
      },
    });
  }, [finalize, moveToStep]);

  const start = useCallback(
    async ({ force = false } = {}) => {
      const key = userKeyRef.current;
      if (!key) return;
      if (driverRef.current?.isActive() && !force) return;
      stop();
      finalizingRef.current = false;
      transitioningRef.current = false;

      if (force) {
        autoAttemptedForRef.current = key;
      } else {
        const local = readLocalTourState(key);
        const serverVersion = serverTourVersion(profileRef.current);
        if (!shouldAutoStart({ serverVersion, localState: local })) {
          if (shouldSyncLocalState(serverVersion, local)) {
            void syncPendingLocalState(key, local);
          }
          return;
        }
      }

      const first = TOUR_STEPS[0];
      const desired = first.route ? first.route() : '';
      if (desired && desired !== currentPath()) {
        try {
          await routerRef.current.push(desired);
        } catch {
          /* ignore navigation failure */
        }
        await sleep(50);
      }
      await waitForTarget(first, first.waitMs ?? 5000);
      await sleep(150);

      driverRef.current = buildDriver();
      driverRef.current.drive(0);
    },
    [buildDriver, currentPath, stop, syncPendingLocalState]
  );

  const maybeAutoStart = useCallback(() => {
    const pathname = routerRef.current?.pathname || '';
    if (!pathname.startsWith('/app')) return;
    const key = userKeyRef.current;
    if (!key || autoAttemptedForRef.current === key) return;
    autoAttemptedForRef.current = key;
    const local = readLocalTourState(key);
    const serverVersion = serverTourVersion(profileRef.current);
    if (shouldSyncLocalState(serverVersion, local)) {
      void syncPendingLocalState(key, local);
    }
    if (!shouldAutoStart({ serverVersion, localState: local })) return;
    void start({ force: false });
  }, [start, syncPendingLocalState]);

  useEffect(() => {
    if (!router.pathname.startsWith('/app')) return;
    if (!userKey) return;
    if (autoAttemptedForRef.current === userKey) return;
    const timer = setTimeout(() => {
      maybeAutoStart();
    }, 450);
    return () => clearTimeout(timer);
  }, [router.pathname, userKey, maybeAutoStart]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const value = useMemo(
    () => ({
      maybeAutoStart,
      start,
      stop,
    }),
    [maybeAutoStart, start, stop]
  );

  return (
    <ProductTourContext.Provider value={value}>{children}</ProductTourContext.Provider>
  );
};

export default ProductTourProvider;
