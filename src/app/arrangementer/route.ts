import { sitePageResponse } from '@/lib/site/render';

// Live prayer times and events on every request; the CDN keeps each page for a minute (see sitePageResponse).
export const dynamic = 'force-dynamic';

export function GET() {
  return sitePageResponse('arrangementer');
}
