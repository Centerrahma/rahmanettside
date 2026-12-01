// WhatsApp channels have no API, so the board shares by hand. On a PC the share is a wa.me link with
// the text; on a phone the component uses the share menu with the picture (DelWhatsApp.tsx).
export const waLenke = (tekst: string) => `https://wa.me/?text=${encodeURIComponent(tekst)}`;
