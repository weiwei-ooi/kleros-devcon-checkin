// GENERATED from site/config.js by scripts/apps-script-bundle.sh. Do not edit; edit site/config.js and rerun.
// Booth settings, read by the pages and by the Apps Script backend (scripts/apps-script-bundle.sh puts this file
// in front of Code.gs), so it must not use any browser object.
// endpoint: the Apps Script web app URL (see README.md, step 2). Leave it empty for demo mode: check-ins stay on the device.
// Each Devcon: update phase, edition, city, dates, timeZone, venue, merch, hubs, staff and privacy.deleteBy, and
// LOCAL_KEYWORDS in matching.js (README "New Devcon year").
var KLEROS_BOOTH_CONFIG = {
  endpoint: 'https://script.google.com/macros/s/AKfycbzxw7RFUWHJGAD78-9hdmmE4KmNctwLPnpZfD134d_fuoSEQ6MRgKDy7GgWuR9A8D-vzg/exec',
  phase: 'closed',                                   // 'open' | 'closed' | 'upcoming'; anything else = 'closed'
  edition: 'Devcon VIII',
  city: 'Mumbai',
  dates: { start: '2026-11-03', end: '2026-11-06', label: '3–6 Nov 2026' },
  timeZone: 'Asia/Kolkata',
  venue: 'Jio World Centre',
  siteUrl: 'https://devcon.kleros.io',
  docsUrl: 'https://ask.kleros.io',                 // Ask Kleros (docs.html) for every event: devs point this domain at the site
  slogan: 'Trust at Machine Speed',
  tagline: ['AI agents', 'Agent payments', 'Agentic Court'],
  hero: { lede: 'When your agents, markets or users disagree,', ledeEm: 'who decides?' },
  meta: { title: 'Kleros at Devcon', description: 'Kleros at Devcon: decentralized dispute resolution for AI agents, prediction markets and enterprise. Meet the team.' },

  // Page copy for the phases without a form. {edition}, {city}, {dates}, {deleteBy} and {contact} are filled in by the pages.
  closed: { kicker: 'Thank you', title: 'Thanks for visiting Kleros at {edition}',
            text: 'It was great to meet you in {city}. See you at the next Devcon!', socialsTitle: 'Find Kleros online' },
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
    deleteBy: '6 Nov 2027',                          // 12 months after dates.end
    notice: [
      ['Who', 'Cooperative Kleros (SCIC SAS, 2B rue Dupont-de-l\'Eure, 75020 Paris, France) is responsible for this data.'],
      ['What for', 'To follow up on what you told us, to subscribe you to the Kleros blog if you tick the box (the blog emails you a link to confirm), and to look up your public professional profile (company, role, public work) so the right person contacts you. To keep merch to one per person, we compare your email, X, LinkedIn, Telegram account and name with earlier check-ins at this booth. If you level up your merch, we note which steps you did and, for the Telegram step, your Telegram name or username and account ID.'],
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
    free: { reward: 'Stickers and metallic tattoos', how: 'Free for everyone at the booth', img: ['assets/merch/stickers.jpg', 'assets/merch/tattoo.jpg'] },
    tiers: [
      { id: 'teal', name: 'Teal', color: '#7ff0e0', needs: ['checkin'], how: 'Check in',
        reward: 'Kleros flip-flops', short: 'Kleros flip-flops', img: ['assets/merch/flipflops.jpg'] },
      { id: 'purple', name: 'Purple', color: '#b77bff', needs: ['checkin', 'telegram', 'x', 'linkedin'],
        how: '+ Join the Kleros Telegram, follow Kleros on X and LinkedIn',
        reward: 'Copper bottle or gamcha', short: 'a copper bottle or gamcha', img: ['assets/merch/bottle.jpg', 'assets/merch/gamcha.jpg'] },
      { id: 'gold', name: 'Gold', color: '#f2c46d', needs: ['checkin', 'telegram', 'x', 'linkedin', 'quiz'],
        how: '+ Get all 3 Kleros 101 questions right', reward: 'Kleros kurta', short: 'a Kleros kurta', img: ['assets/merch/kurta.jpg'] }
    ],
    note: 'While stocks last',
    // Ticket copy after merch. Promote Kleros here, never gatekeep: merch is the side thing, the conversation is the point.
    collected: { title: 'Merch collected ✓', hint: 'Wear it well. When AI agents, markets or contracts need a fair verdict, Kleros is the court.' },
    again: { title: 'You’re already in!', hint: 'Your merch went with your first check-in. Stay and talk to us: ask how Kleros settles disputes for agents and prediction markets.' }
  },
  telegram: { bot: 'KlerosDevconBot', group: 'https://t.me/kleros' },
  follow: { x: 'https://x.com/kleros_io', linkedin: 'https://www.linkedin.com/company/kleros/' },

  // Community Hubs card on the ticket screen (with dates.label and venue). Copy is kept neutral on purpose: the hubs
  // are community spaces, not Kleros-run, and each has a no-promotion policy. Describe the topics, not who organises them.
  hubs: { show: false, kicker: 'Also at Devcon', title: 'Community Hubs',
          list: [
            { name: 'Legal & Governance Hub', about: 'Dispute resolution, arbitration, token rights and compliance as institutions and AI agents come onchain.' },
            { name: 'Agentic Hub', about: 'Agent identity and reputation (ERC-8004), agent payments, and who is accountable when an agent deal goes wrong.' },
            { name: 'Prediction Markets Hub', about: 'How markets resolve: oracles, resolution design and settling disputed outcomes, alongside liquidity and futarchy.' }
          ],
          note: 'Check the Devcon app for each hub’s schedule' },
  staff: [],                                         // first names for Connect "Who did you talk to?"; owner fills. Empty = free text
  kiosk: { resetSeconds: 12 }
};
(function (c) {
  c.event = c.edition + ' ' + c.city;               // stored with every row; curate reads it
  c.blog.label = c.edition + ' booth';               // Ghost label (create it in Ghost admin each year)
  c.privacyContact = c.privacy.contact;              // old name, kept for readers
})(KLEROS_BOOTH_CONFIG);
