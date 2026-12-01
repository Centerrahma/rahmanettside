'use client';

// The post form on /styret. Works the same on a phone and a PC. A picture is shrunk in the browser
// before it is sent (phone photos are often 5–10 MB, over Vercel's request limit); the server
// checks it again and removes its metadata.
import { useActionState, useEffect, useRef, useState } from 'react';
import { lagreInnlegg, type SkjemaTilstand } from '@/app/styret/handlinger';
import type { Verdier } from '@/lib/styret/skjema';
import s from './styret.module.css';

const LANGSIDE = 2160;

/** A JPEG no longer than LANGSIDE on its long side, upright; the original if the browser can't read it. */
async function krymp(fil: File): Promise<File> {
  // a small JPEG goes as it is; the server turns it upright and strips its metadata anyway
  if (fil.type === 'image/jpeg' && fil.size < 1_500_000) return fil;
  try {
    const bilde = await createImageBitmap(fil, { imageOrientation: 'from-image' });
    const skala = Math.min(1, LANGSIDE / Math.max(bilde.width, bilde.height));
    const lerret = document.createElement('canvas');
    lerret.width = Math.round(bilde.width * skala);
    lerret.height = Math.round(bilde.height * skala);
    lerret.getContext('2d')!.drawImage(bilde, 0, 0, lerret.width, lerret.height);
    const blob = await new Promise<Blob | null>((ok) => lerret.toBlob(ok, 'image/jpeg', 0.88));
    return blob ? new File([blob], 'bilde.jpg', { type: 'image/jpeg' }) : fil;
  } catch {
    return fil;
  }
}

type Egenskaper = {
  id?: string;
  /** The post's last edit, so the browser fetches a newly stored picture instead of an old copy. */
  versjon?: string;
  start: Verdier;
  harBilde?: boolean;
  publisert?: boolean;
};

/** Holds the save action; each answer from the server starts the fields afresh from what it sent back. */
export function InnleggSkjema(e: Egenskaper) {
  const [tilstand, send, sender] = useActionState<SkjemaTilstand, FormData>(lagreInnlegg, { feil: {}, verdier: e.start, forsok: 0 });
  return <Felter key={tilstand.forsok} {...e} tilstand={tilstand} send={send} sender={sender} />;
}

function Felter({ id, harBilde = false, publisert = false, versjon = '', tilstand, send, sender }: Egenskaper & {
  tilstand: SkjemaTilstand;
  send: (f: FormData) => void;
  sender: boolean;
}) {
  const v = tilstand.verdier;
  const feil = tilstand.feil;
  const [type, settType] = useState(v.type === 'arrangement' ? 'arrangement' : 'kunngjoring');
  const [valgtBilde, settValgtBilde] = useState<string | null>(null);
  const [fjern, settFjern] = useState(false);
  const [plakat, settPlakat] = useState<string | null>(null);
  const [lagerPlakat, settLagerPlakat] = useState(false);
  const skjema = useRef<HTMLFormElement>(null);
  const filFelt = useRef<HTMLInputElement>(null);
  // Which button was pressed. Kept in a field of its own: the pressed button's name and value did
  // not always reach the action (found when «Publiser» on a draft saved it as a draft again).
  const handling = useRef<HTMLInputElement>(null);
  const velg = (h: 'lagre' | 'publiser') => () => { if (handling.current) handling.current.value = h; };

  useEffect(() => () => { if (valgtBilde) URL.revokeObjectURL(valgtBilde); }, [valgtBilde]);
  useEffect(() => () => { if (plakat) URL.revokeObjectURL(plakat); }, [plakat]);

  async function velgBilde(e: React.ChangeEvent<HTMLInputElement>) {
    const fil = e.target.files?.[0];
    if (!fil) return settValgtBilde(null);
    const mindre = await krymp(fil);
    const overfor = new DataTransfer();
    overfor.items.add(mindre);
    e.target.files = overfor.files;
    settValgtBilde(URL.createObjectURL(mindre));
    settFjern(false);
  }

  function fjernValgt() {
    if (filFelt.current) filFelt.current.value = '';
    settValgtBilde(null);
  }

  async function visPlakat() {
    if (!skjema.current) return;
    settLagerPlakat(true);
    const data = new FormData(skjema.current);
    data.delete('bilde');
    const svar = await fetch('/api/styret/forhandsvis', { method: 'POST', body: data });
    settLagerPlakat(false);
    if (svar.ok) settPlakat(URL.createObjectURL(await svar.blob()));
    else settPlakat(null);
  }

  const feilFor = (navn: string) => (feil[navn] ? <p className={s.feil} id={`feil-${navn}`}>{feil[navn]}</p> : null);
  const beskrevet = (navn: string) => (feil[navn] ? { 'aria-invalid': true, 'aria-describedby': `feil-${navn}` } : {});
  const brukerLagret = harBilde && !fjern && !valgtBilde;

  return (
    <form ref={skjema} action={send} className={s.skjema} noValidate>
      {id && <input type="hidden" name="id" value={id} />}
      <input ref={handling} type="hidden" name="handling" defaultValue="lagre" />

      <fieldset className={s.typer}>
        <legend>Hva slags innlegg?</legend>
        {([['kunngjoring', 'Kunngjøring'], ['arrangement', 'Arrangement']] as const).map(([verdi, navn]) => (
          <label key={verdi} className={s.type} data-valgt={type === verdi ? '' : undefined}>
            <input type="radio" name="type" value={verdi} checked={type === verdi} onChange={() => settType(verdi)} />
            {navn}
          </label>
        ))}
      </fieldset>

      <label className={s.felt}>
        <span>Tittel</span>
        <input name="tittel" defaultValue={v.tittel} maxLength={120} autoComplete="off" {...beskrevet('tittel')} />
        {feilFor('tittel')}
      </label>

      <label className={s.felt}>
        <span>Tekst <em>(valgfritt)</em></span>
        <textarea name="tekst" defaultValue={v.tekst} rows={6} {...beskrevet('tekst')} />
        <small>En tom linje gir nytt avsnitt.</small>
        {feilFor('tekst')}
      </label>

      {type === 'arrangement' && (
        <div className={s.rad}>
          <label className={s.felt}>
            <span>Starter</span>
            <input type="datetime-local" name="start" defaultValue={v.start} {...beskrevet('start')} />
            {feilFor('start')}
          </label>
          <label className={s.felt}>
            <span>Slutter <em>(valgfritt)</em></span>
            <input type="datetime-local" name="slutt" defaultValue={v.slutt} {...beskrevet('slutt')} />
            {feilFor('slutt')}
          </label>
          <label className={`${s.felt} ${s.hel}`}>
            <span>Sted <em>(valgfritt)</em></span>
            <input name="sted" defaultValue={v.sted} placeholder="Tvetenveien 152A" maxLength={120} />
          </label>
        </div>
      )}

      <div className={s.felt}>
        <span id="bilde-navn">Bilde eller plakat <em>(valgfritt)</em></span>
        {valgtBilde ? (
          <div className={s.valgt}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: preview */}
            <img src={valgtBilde} alt="Bildet du har valgt" />
            <button type="button" className={s.lenkeknapp} onClick={fjernValgt}>Velg et annet</button>
          </div>
        ) : brukerLagret ? (
          <div className={s.valgt}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the post's own picture route */}
            <img src={`/api/innlegg/${id}/bilde.jpg?v=${versjon}`} alt="Bildet som er lagret" />
            <button type="button" className={s.lenkeknapp} onClick={() => settFjern(true)}>Fjern bildet og bruk plakaten</button>
          </div>
        ) : (
          <p className={s.hjelp}>Uten bilde lages en grønn plakat med tittelen{type === 'arrangement' ? ', dagen og klokkeslettet' : ''}.</p>
        )}
        <input ref={filFelt} id="bilde-fil" type="file" name="bilde" accept="image/jpeg,image/png,image/webp,image/heic" onChange={velgBilde}
          aria-labelledby="bilde-navn" className={s.skjult} {...beskrevet('bilde')} />
        {!valgtBilde && (
          <label htmlFor="bilde-fil" className={`${s.sekundaer} ${s.velg}`}>{brukerLagret ? 'Bytt bilde' : 'Velg bilde'}</label>
        )}
        {fjern && <input type="hidden" name="fjernBilde" value="ja" />}
        {feilFor('bilde')}
      </div>

      {!valgtBilde && !brukerLagret && (
        <div className={s.plakat}>
          <button type="button" className={s.sekundaer} onClick={visPlakat} disabled={lagerPlakat}>
            {lagerPlakat ? 'Lager plakaten …' : 'Forhåndsvis plakaten'}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: preview */}
          {plakat && <img src={plakat} alt="Slik blir plakaten" />}
        </div>
      )}

      {Object.keys(feil).length > 0 && <p className={s.feilsamlet} role="alert">Noe må rettes før innlegget kan lagres. Se feltene over.</p>}

      <div className={s.knapper}>
        {publisert ? (
          <button className={s.primaer} data-handling="lagre" onClick={velg('lagre')} disabled={sender}>{sender ? 'Lagrer …' : 'Lagre endringene'}</button>
        ) : (
          <>
            <button className={s.primaer} data-handling="publiser" onClick={velg('publiser')} disabled={sender}>{sender ? 'Lagrer …' : 'Publiser'}</button>
            <button className={s.sekundaer} data-handling="lagre" onClick={velg('lagre')} disabled={sender}>Lagre som utkast</button>
          </>
        )}
      </div>
    </form>
  );
}
