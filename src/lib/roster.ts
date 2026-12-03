// Roster card shown inside an article. Everything in it is typed in the editor.
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export type RosterPlayer = { role?: string | null; name: string; realName?: string | null; photo?: string | null; tag?: string | null; gold?: boolean | null };
export type RosterCard = {
  team: string; subtitle?: string | null; logo?: string | null; logoWhite?: boolean | null;
  players: RosterPlayer[]; footLabel?: string | null; footText?: string | null;
};

const SIL = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="50" cy="40" r="18" fill="currentColor"/><path d="M12 100c4-26 19-38 38-38s34 12 38 38z" fill="currentColor"/></svg>';

// Small lane icons (our own simple drawings), picked from the role text.
const ICON: Record<string, string> = {
  top: '<path d="M2 2h12l-3 3H5v6l-3 3z" fill="currentColor"/><rect x="9" y="9" width="5" height="5" fill="none" stroke="currentColor" stroke-width="1.2"/>',
  jungle: '<path d="M8 15c0-5-2-8-6-12 4 1 6 3 6 6 0-3 2-5 6-6-4 4-6 7-6 12z" fill="currentColor"/>',
  mid: '<path d="M2 14 14 2" stroke="currentColor" stroke-width="2.4"/><path d="M2 2h5L2 7zM14 14H9l5-5z" fill="currentColor" opacity=".55"/>',
  bot: '<path d="M14 14H2l3-3h6V5l3-3z" fill="currentColor"/><rect x="2" y="2" width="5" height="5" fill="none" stroke="currentColor" stroke-width="1.2"/>',
  support: '<path d="M8 2 13 5v4c0 3-2 5-5 6-3-1-5-3-5-6V5z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 5v7M5 8h6" stroke="currentColor" stroke-width="1.4"/>',
  coach: '<path d="M3 4h10v8H3z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 2h4v2H6zM5.5 8l2 2 3-4" fill="none" stroke="currentColor" stroke-width="1.3"/>',
};
const laneOf = (role: string) => {
  const r = role.toLowerCase();
  return /top/.test(r) ? 'top' : /jung|jgl/.test(r) ? 'jungle' : /mid/.test(r) ? 'mid' : /adc|bot|marks/.test(r) ? 'bot' : /sup/.test(r) ? 'support' : /coach/.test(r) ? 'coach' : null;
};
const icon = (k: string | null) => (k ? `<svg class="ri" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">${ICON[k]}</svg>` : '');

/** photos: resized photo URL per player (same order), or undefined. */
export function rosterHtml(c: RosterCard, logoSrc?: string, photos: (string | undefined)[] = []): string {
  const initials = c.team.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  const badge = logoSrc
    ? `<img class="roster-logo${c.logoWhite ? ' white' : ''}" src="${esc(logoSrc)}" alt="" width="28" height="28" loading="lazy" decoding="async">`
    : `<span class="roster-badge" aria-hidden="true">${esc(initials)}</span>`;
  const anyPhoto = photos.some(Boolean);
  const tiles = c.players.map((p, i) => {
    const tba = /^(tba|tbd|\?)$/i.test(p.name.trim());
    const photo = anyPhoto
      ? `<span class="roster-photo">${photos[i] ? `<img src="${esc(photos[i]!)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : SIL}</span>`
      : '';
    // Tag chip, one line: "New · from T1" shows as NEW (gold) / FROM T1.
    const parts = (p.tag ?? '').split(/\s+[·\/–-]\s+|\s*·\s*/).map((x) => x.trim()).filter(Boolean);
    const tag = parts.length
      ? `<span class="roster-tag${p.gold ? ' is-new' : ''}">${parts.map((x, k) => `<span class="${k === 0 ? 'rt-a' : 'rt-b'}">${esc(x)}</span>`).join('<span class="rt-sep" aria-hidden="true">/</span>')}</span>`
      : '';
    const role = p.role ? `<span class="roster-role">${icon(laneOf(p.role))}${esc(p.role)}</span>` : '';
    return `<li${tba ? ' class="tba"' : ''}${p.realName ? ` title="${esc(p.realName)}"` : ''}>${role}${photo}<b class="roster-name">${esc(p.name)}</b>${tag}</li>`;
  }).join('');
  const foot = c.footLabel || c.footText
    ? `<div class="roster-foot">${icon('coach')}${c.footLabel ? `<span>${esc(c.footLabel)}</span>` : ''}<b>${esc(c.footText || 'TBA')}</b></div>` : '';
  return `<figure class="roster" aria-label="${esc(c.team + (c.subtitle ? ', ' + c.subtitle : ''))}">`
    + `<div class="roster-head">${badge}<span class="roster-title"><b>${esc(c.team)}</b>${c.subtitle ? ` <span>${esc(c.subtitle)}</span>` : ''}</span></div>`
    + (tiles ? `<ul class="roster-list" style="--n:${Math.min(Math.max(c.players.length, 1), 6)}">${tiles}</ul>` : '')
    + foot
    + `</figure>`;
}
