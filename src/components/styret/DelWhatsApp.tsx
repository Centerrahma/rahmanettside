'use client';

// WhatsApp channels have no API, so the board shares by hand, in as few taps as the device allows:
// on a phone the share menu opens with the poster and the text (pick WhatsApp, then the channel);
// where the share menu can't take a picture (most PCs), the button is a plain link that opens
// WhatsApp with the text and the post's link. Copy and download are always there.
// The poster is fetched when the page opens, not on the tap: iPhone only allows the share menu
// straight from a tap, with nothing awaited in between.
import { useEffect, useState } from 'react';
import { waLenke } from '@/lib/publisering/whatsapp';
import s from './styret.module.css';

export function DelWhatsApp({ tekst, bilde, filnavn }: { tekst: string; bilde: string; filnavn: string }) {
  const [fil, settFil] = useState<File | null>(null);
  const [melding, settMelding] = useState('');

  useEffect(() => {
    let aktiv = true;
    fetch(bilde)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!aktiv || !blob) return;
        const f = new File([blob], `${filnavn}.jpg`, { type: 'image/jpeg' });
        if (navigator.canShare?.({ files: [f] })) settFil(f);
      })
      .catch(() => {});
    return () => { aktiv = false; };
  }, [bilde, filnavn]);

  function del() {
    if (!fil) return;
    navigator.share({ files: [fil], text: tekst }).catch((err) => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) settMelding('Delingen ble avbrutt. Prøv igjen, eller bruk «Kopier tekst».');
    });
  }

  async function kopier() {
    try {
      await navigator.clipboard.writeText(tekst);
      settMelding('Teksten er kopiert.');
    } catch {
      settMelding('Kunne ikke kopiere. Merk teksten under og kopier den selv.');
    }
  }

  return (
    <section className={s.whatsapp} aria-labelledby="wa-h">
      <h2 id="wa-h">Del i WhatsApp-kanalen</h2>
      <p className={s.hjelp}>WhatsApp-kanaler kan ikke få innlegg automatisk. Trykk «Del til WhatsApp», velg WhatsApp og moskeens kanal, og send.</p>
      <div className={s.knapperRad}>
        {fil ? (
          <button type="button" className={s.primaer} onClick={del}>Del til WhatsApp</button>
        ) : (
          <a className={s.primaer} href={waLenke(tekst)} target="_blank" rel="noopener noreferrer">Del til WhatsApp</a>
        )}
        <button type="button" className={s.sekundaer} onClick={kopier}>Kopier tekst</button>
        <a className={s.sekundaer} href={bilde} download={`${filnavn}.jpg`}>Last ned bilde</a>
      </div>
      {melding && <p className={s.melding} role="status">{melding}</p>}
      <details className={s.waTekst}>
        <summary>Se teksten som deles</summary>
        <pre>{tekst}</pre>
      </details>
    </section>
  );
}
