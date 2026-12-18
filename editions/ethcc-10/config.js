// Booth settings, read by the pages and by the Apps Script backend (scripts/apps-script-bundle.sh puts this file
// in front of Code.gs), so it must not use any browser object.
// endpoint: the Apps Script web app URL (see README.md, step 2). Leave it empty for demo mode: check-ins stay on the device.
// EthCC [10], Cannes: laid over site/ by scripts/build.sh (README "One codebase, one folder per conference").
// Its own Apps Script project and Sheet: paste the URL of its /exec here as endpoint. Empty = demo mode.
var KLEROS_BOOTH_CONFIG = {
  endpoint: '',
  phase: 'upcoming',                                   // 'open' | 'closed' | 'upcoming'; anything else = 'closed'
  edition: 'EthCC [10]',
  city: 'Cannes',
  dates: { start: '2027-04-13', end: '2027-04-16', label: '13–16 Apr 2027' },   // TODO: confirm EthCC [10]'s exact dates
  timeZone: 'Europe/Paris',
  venue: 'Palais des Festivals',
  siteUrl: 'https://ethcc.kleros.io',
  docsUrl: 'https://ask.kleros.io',                 // Ask Kleros (docs.html) for every event: devs point this domain at the site
  slogan: 'Le Jury a tranché',
  tagline: ['Prediction markets', 'AI agents', 'Agentic Court'],
  hero: { lede: 'When a market resolves wrong or an agent deal goes sideways,', ledeEm: 'who decides?' },
  meta: { title: 'Kleros at EthCC', description: 'Kleros at EthCC: the neutral verdict for prediction markets and AI agents. Grab a baguette, meet the team.' },

  // Page copy for the phases without a form. {edition}, {city}, {dates}, {deleteBy} and {contact} are filled in by the pages.
  closed: { kicker: 'Thank you', title: 'Thanks for visiting Kleros at {edition}',
            text: 'It was great to meet you in {city}. À bientôt, see you at the next one!', socialsTitle: 'Find Kleros online' },
  upcoming: { kicker: 'Coming soon', title: 'Kleros at {edition}',
              text: 'Find the Kleros booth in {city}, {dates}. Check-in opens at the booth.', socialsTitle: 'Find Kleros online' },
  luma: { label: 'Follow us on Luma for future events', name: 'Kleros Events', url: 'https://luma.com/calendar/cal-wT4PGR4VDsPj37o' },
  socials: [
    { id: 'x', label: 'X', url: 'https://x.com/kleros_io' },
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/company/kleros/' },
    { id: 'telegram', label: 'Telegram', url: 'https://t.me/kleros' },
    { id: 'discord', label: 'Discord', url: 'https://discord.gg/MhXQGCyHd9' },
    { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@kleros_io' },
    { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/kleros_io/' },
    { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@kleros_io' },
    { id: 'github', label: 'GitHub', url: 'https://github.com/kleros' },
    { id: 'blog', label: 'Blog', url: 'https://blog.kleros.io' },
    { id: 'website', label: 'Website', url: 'https://kleros.io' }
  ],

  privacy: {
    contact: 'weiwei@kleros.io',                     // switch to a shared inbox (owner to supply)
    deleteBy: '16 Apr 2028',                          // 12 months after dates.end
    notice: [
      ['Who', 'Cooperative Kleros (SCIC SAS, 2B rue Dupont-de-l\'Eure, 75020 Paris, France) is responsible for this data.'],
      ['What for', 'To follow up on what you told us, to subscribe you to the Kleros blog if you tick the box (the blog emails you a link to confirm), and to look up your public professional profile (company, role, public work) so the right person contacts you. To keep the jury prize to one per person, we compare your email and name with earlier entries at this booth, and note when it was handed over.'],
      ['Where', 'Stored in Kleros\'s Google Workspace and deleted by {deleteBy}, unless you stay subscribed to the blog. A request to connect with the team is announced in the team\'s Telegram chat with your first name and company. Blog subscriptions are held by Ghost, the platform the Kleros blog runs on.'],
      ['Your choices', 'Unsubscribe from any email, or ask us to see, correct or delete your details at any time: {contact}, or at the booth.']
    ]
  },

  // The blog box subscribes visitors to the Kleros blog (Ghost), which emails them a link to confirm.
  // blog.label (set below) tags them in Ghost: create a label with that exact name in Ghost admin each year.
  blog: { url: 'https://blog.kleros.io' },

  // Merch ladder, shown above the form and on the final screen. Any number of tiers; each tier's `needs` are steps
  // from MERCH_STEPS in matching.js and include the previous tier's. `reward` is shown on the ladder and the ticket,
  // `short` inside sentences, `img` is one picture or several. The Curate game and staff desk use these only with
  // exactly 3 tiers. This year's stock: docs/events/devcon-viii.md.
  merch: {
    free: { reward: 'Kleros stickers', how: 'Free for everyone at the booth', img: [] },
    tiers: [
      { id: 'baguette', name: 'Baguette', color: '#e9b45c', needs: ['checkin'], how: 'Check in and tell us what you’re building',
        reward: 'A squishy Kleros baguette', short: 'a squishy baguette', img: ['assets/merch/baguette.svg'] },
      { id: 'mariniere', name: 'Marinière', color: '#9747ff', needs: ['checkin', 'connect'],
        how: '+ Talk to the team, then leave your details so we can follow up',
        reward: 'Kleros marinière or béret', short: 'a marinière or béret', img: ['assets/merch/mariniere.svg', 'assets/merch/beret.svg'] }
    ],
    note: 'While stocks last',
    title: 'Come for the baguette, stay for the chat',
    fine: 'Check in below for your baguette. Want the marinière? Easy: come talk to us. While stocks last.',
    // The second step: a real conversation at the booth, then the Connect page (pre-filled) so nobody's contact gets lost.
    steps: { connect: { title: 'Talk to us', sub: 'Tell us what you’re building. After the chat, leave your details here so the right person follows up.',
                        button: 'Stay in touch', todo: 'talk to the team' } },
    collected: { title: 'Merci ! Merch collected ✓', hint: 'Wear it around Cannes. When a market or an agent needs a fair verdict, Kleros has the jury.' },
    again: { title: 'You’re already in!', hint: 'Your merch went with your first check-in. Stay and talk to us: ask how Kleros resolves prediction markets and agent disputes.' }
  },
  curate: false,                                     // no Curate game at this booth: hides its card on the ticket
  telegram: { bot: '', group: 'https://t.me/kleros' },
  follow: { x: 'https://x.com/kleros_io', linkedin: 'https://www.linkedin.com/company/kleros/' },
  hubs: { show: false, list: [] },
  // Companies visitors in Cannes may mention, matched like the shared keywords (Devcon's are in matching.js).
  localKeywords: { enterprise: ['societe generale', 'sg forge', 'bnp paribas', 'axa', 'ledger'], community: [] },
  staff: [],                                         // first names for Connect "Who did you talk to?"; owner fills. Empty = free text
  kiosk: { resetSeconds: 12 }
};
(function (c) {
  c.event = c.edition + ' ' + c.city;               // stored with every row; curate reads it
  c.blog.label = c.edition + ' booth';               // Ghost label (create it in Ghost admin each year)
  c.privacyContact = c.privacy.contact;              // old name, kept for readers
})(KLEROS_BOOTH_CONFIG);
