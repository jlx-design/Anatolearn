import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { REGIONS } from '@/lib/anatomy';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import Chip from '@/pages/steeplechase/Chip';
import Station from '@/pages/steeplechase/Station';
import Results from '@/pages/steeplechase/Results';
import KeyedSpecimens from '@/pages/steeplechase/KeyedSpecimens';
import { buildCircuit, COUNTS, TIMES } from '@/pages/steeplechase/circuit';

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Steeplechase() {
  const [params] = useSearchParams();
  const imageParam = params.get('image') || '';
  const modeParam = params.get('mode') === 'exam' ? 'exam' : imageParam ? 'practice' : 'timed';
  const paperTitle = params.get('title') || '';
  const autoStart = Boolean(imageParam) || params.get('auto') === '1';
  const reveal = modeParam === 'practice';

  const [phase, setPhase] = useState('setup'); // setup | run | done
  const [keys, setKeys] = useState([]);
  const [images, setImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [region, setRegion] = useState(params.get('region') || 'all');
  const [count, setCount] = useState(Number(params.get('count')) || 20);
  const [seconds, setSeconds] = useState(Number(params.get('seconds')) || (imageParam ? 90 : 60));

  const [circuit, setCircuit] = useState([]);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState([]);
  const startedAtRef = useRef(new Date().toISOString());
  const autoStarted = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // The station bank and its specimens arrive together, already filtered to playable
        // stations (published specimen with a numbered key), so one call is all a circuit needs.
        const res = await base44.functions.invoke('getStations', {});
        const data = res?.data || {};
        if (!active) return;
        setKeys(data.stations || []);
        setImages(data.images || {});
      } catch (err) {
        if (active) setError('Could not load the station bank. Please refresh and try again.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const usableKeys = useMemo(() => keys.filter((k) => images[k.image_id]), [keys, images]);

  const regionCounts = useMemo(() => {
    const counts = {};
    usableKeys.forEach((k) => {
      counts[k.region] = (counts[k.region] || 0) + 1;
    });
    return counts;
  }, [usableKeys]);

  const pool = useMemo(() => {
    if (imageParam) return usableKeys.filter((k) => k.image_id === imageParam);
    return region === 'all' ? usableKeys : usableKeys.filter((k) => k.region === region);
  }, [usableKeys, region, imageParam]);

  const start = useCallback(() => {
    const stations = imageParam
      ? [...pool].sort((a, b) => (a.number || 0) - (b.number || 0))
      : buildCircuit(pool, Math.min(count, pool.length));
    startedAtRef.current = new Date().toISOString();
    setCircuit(stations);
    setResponses([]);
    setIndex(0);
    setPhase('run');
  }, [pool, count, imageParam]);

  useEffect(() => {
    if (!loading && autoStart && !autoStarted.current && pool.length) {
      autoStarted.current = true;
      start();
    }
  }, [loading, autoStart, pool.length, start]);

  const record = useCallback(
    (answer, timeUsed) => {
      const key = circuit[index];
      setResponses((prev) => [...prev, { key, answer, timeUsed }]);
      if (index + 1 >= circuit.length) setPhase('done');
      else setIndex((i) => i + 1);
    },
    [circuit, index],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[380px] w-full" />
      </div>
    );
  }

  if (error) {
    return <div className="rounded-lg border border-destructive/40 p-6 text-[13px] text-destructive">{error}</div>;
  }

  if (imageParam && !pool.length) {
    return (
      <div className="mx-auto max-w-xl py-14 text-center">
        <p className="eyebrow">Specimen practice</p>
        <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.01em]">This specimen's answer key isn't loaded yet</h1>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
          You can still study it in the library. To be tested now, pick one of the {new Set(usableKeys.map((k) => k.image_id)).size} keyed
          specimens below, or run a mixed steeplechase.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild><Link to="/steeplechase">Open the steeplechase</Link></Button>
          <Button asChild variant="outline"><Link to={`/library/${imageParam}`}>Back to the specimen</Link></Button>
        </div>
        <KeyedSpecimens keys={usableKeys} images={images} />
      </div>
    );
  }

  if (phase === 'run' && circuit[index]) {
    const key = circuit[index];
    return (
      <Station
        key={`${key.id}-${index}`}
        stationKey={key}
        image={images[key.image_id]}
        position={index + 1}
        total={circuit.length}
        seconds={seconds}
        reveal={reveal}
        heading={paperTitle || (imageParam ? images[imageParam]?.title : '')}
        onSubmit={record}
        onQuit={() => setPhase('done')}
      />
    );
  }

  if (phase === 'done') {
    return (
      <Results
        responses={responses}
        total={responses.length}
        images={images}
        title={paperTitle || (imageParam ? images[imageParam]?.title : '') || 'Steeplechase circuit'}
        mode={modeParam}
        region={imageParam ? images[imageParam]?.region : region === 'all' ? '' : region}
        startedAt={startedAtRef.current}
        onRestart={() => setPhase('setup')}
        onRetry={start}
      />
    );
  }

  // Setup
  const regionsWithKeys = REGIONS.filter((r) => regionCounts[r.id]);
  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Timed practical</p>
      <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.02em]">Steeplechase</h1>
      <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
        Move station to station against the bell. Each station shows a cadaveric specimen and its numbered key. Name the
        structure at the number asked. When the time runs out, the circuit moves on — just like the real thing.
      </p>

      <div className="mt-8 space-y-7 rounded-xl border border-border bg-card p-6">
        <div>
          <p className="eyebrow mb-2.5">Region</p>
          <div className="flex flex-wrap gap-2">
            <Chip active={region === 'all'} onClick={() => setRegion('all')}>
              All regions <span className="opacity-60">· {usableKeys.length}</span>
            </Chip>
            {regionsWithKeys.map((r) => (
              <Chip key={r.id} active={region === r.id} onClick={() => setRegion(r.id)}>
                {r.name} <span className="opacity-60">· {regionCounts[r.id]}</span>
              </Chip>
            ))}
          </div>
        </div>

        <div className="grid gap-7 sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-2.5">Stations</p>
            <div className="flex gap-2">
              {COUNTS.map((c) => (
                <Chip key={c} active={count === c} onClick={() => setCount(c)}>
                  {c}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow mb-2.5">Seconds per station</p>
            <div className="flex gap-2">
              {TIMES.map((t) => (
                <Chip key={t} active={seconds === t} onClick={() => setSeconds(t)}>
                  {t}s
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {Math.min(count, pool.length)} stations · about {Math.ceil((Math.min(count, pool.length) * seconds) / 60)} min
          </p>
          <Button onClick={start} disabled={!pool.length} className="gap-2">
            Start the circuit <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <p className="mt-4 text-[11.5px] leading-relaxed text-muted-foreground">
        Marking accepts common abbreviations (n., a., v., m.) and gives half a mark for a near-miss in spelling. Specimens:
        Bassett Collection of Stereoscopic Images of Human Anatomy, Stanford University — CC BY-SA 4.0.
      </p>
    </div>
  );
}
