// Roster card shown inside an article. Everything in it is typed in the editor.
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export type RosterPlayer = { role?: string | null; name: string; realName?: string | null; photo?: string | null; tag?: string | null; gold?: boolean | null };
export type RosterCard = {
  team: string; subtitle?: string | null; logo?: string | null; logoWhite?: boolean | null;
  players: RosterPlayer[]; footLabel?: string | null; footText?: string | null;
};

const SIL = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="50" cy="40" r="18" fill="currentColor"/><path d="M12 100c4-26 19-38 38-38s34 12 38 38z" fill="currentColor"/></svg>';

/** photos: resized photo URL per player (same order), or undefined. */
export function rosterHtml(c: RosterCard, logoSrc?: string, photos: (string | undefined)[] = []): string {
  const initials = c.team.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
  const badge = logoSrc
    ? `<span class="roster-logo-tile"><img class="roster-logo${c.logoWhite ? ' white' : ''}" src="${esc(logoSrc)}" alt="" width="26" height="26" loading="lazy" decoding="async"></span>`
    : `<span class="roster-badge" aria-hidden="true">${esc(initials)}</span>`;
  const tiles = c.players.map((p, i) => {
    const tba = /^(tba|tbd|\?)$/i.test(p.name.trim());
    const photo = `<span class="roster-photo">${photos[i] ? `<img src="${esc(photos[i]!)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : SIL}</span>`;
    // Tag "New · from SHFT" with the gold tick: only a NEW badge, top right (the rest of the tag is not shown).
    const parts = (p.tag ?? '').split(/\s+[·\/–-]\s+|\s*·\s*/).map((x) => x.trim()).filter(Boolean);
    const badgeNew = p.gold && parts.length ? `<span class="roster-new">${esc(parts[0])}</span>` : '';
    const sub = '';
    const role = p.role ? `<span class="roster-role">${esc(p.role)}</span>` : '';
    return `<li${tba ? ' class="tba"' : ''}${p.realName ? ` title="${esc(p.realName)}"` : ''}>${photo}<span class="roster-scrim" aria-hidden="true"></span>${badgeNew}`
      + `<span class="roster-text">${role}<b class="roster-name">${esc(p.name)}</b>${sub ? `<span class="roster-sub">${esc(sub)}</span>` : ''}</span></li>`;
  }).join('');
  const foot = c.footLabel || c.footText
    ? `<span class="roster-foot">${c.footLabel ? `${esc(c.footLabel)} ` : ''}<b>${esc(c.footText || 'TBA')}</b></span>` : '';
  return `<figure class="roster" aria-label="${esc(c.team + (c.subtitle ? ', ' + c.subtitle : ''))}">`
    + `<div class="roster-head">${badge}<span class="roster-title"><b>${esc(c.team)}</b>${c.subtitle ? `<span>${esc(c.subtitle)}</span>` : ''}</span>${foot}</div>`
    + (tiles ? `<ul class="roster-list" tabindex="0" aria-label="Players" style="--n:${Math.min(Math.max(c.players.length, 1), 6)}">${tiles}</ul>` : '')
    + `</figure>`;
}
