/* Liza & Krutarth wedding invitation: ALL the content shared by every design lives here.
   Change names, times, venues, photos or the song in this one file and every design updates. */
/* =========================================================
   EDIT HERE: everything the family may want to change
   ========================================================= */
const CONFIG = {
  weddingStart: '2027-01-31T19:30',   // Surat time (IST)
  defaultGuest: 'Our dear family & friends',

  /* BACKGROUND SONG: to change it, drop a new mp3 into /assets and edit these lines.
     file: '' plays the built-in santoor & tanpura melody instead. */
  music: {
    file: 'assets/music.mp3',
    title: 'Mangal Rang',             // shown on the music button
    start: 0,                         // start the song from this second (skip a long intro)
    volume: 0.7,                      // 0 to 1
  },
};

/* OUR STORY for the Storybook and the other designs: each scene = one big photo + up to two polaroids (files live in /img).
   (Royal Velvet has its own five photos: see ROYAL below.) */
const STORY = [
  { season: 'Spring', title: 'Among the <em>tulips</em>', big: 'p-1684', pols: [['p-1731', 'bloom'], ['p-1715', 'us']] },
  { season: 'Golden afternoons', title: 'Slow days by the <em>river</em>', big: 'p-0767', pols: [['p-0734', 'together'], ['p-1254', 'always']] },
  { season: 'Summer', title: 'Bright doors, <em>brighter smiles</em>', big: 'p-2282', pols: [['p-2289', 'sunshine'], ['p-2300', 'joy']] },
  { season: 'City lights', title: 'London, <em>hand in hand</em>', big: 'p-2524', pols: [['p-2402', 'wanderers'], ['p-3356', 'evenings']] },
  { season: 'Winter', title: 'Under the <em>winter lights</em>', big: 'p-5380', pols: [['p-5375', 'forever']] },
];
/* FULL ALBUM for the Storybook and the other designs (in this order) */
const ALBUM = ['p-0760', 'p-1684', 'p-1731', 'p-1715', 'p-1688', 'p-1673', 'p-0767', 'p-1254', 'p-0705', 'p-0734', 'p-0744',
  'p-2282', 'p-2289', 'p-2300', 'p-2238', 'p-2244', 'p-2373', 'p-2524', 'p-2402', 'p-3356', 'p-1295', 'p-1301', 'p-1316', 'p-1370',
  'p-1230', 'p-12431', 'p-fullsizerender3', 'p-6239', 'p-6500', 'p-5380', 'p-5375'];
/* ROYAL VELVET DESIGN: it shows only these five photos (files live in /img/royal).
   story = the photos in "Our story", album = every photo opened by "Open the album" (in this order).
   Swap a photo by replacing its file in /img/royal (and /img/royal/sm) under the same name. */
const ROYAL = {
  story: [
    { photo: 'mural', season: 'Just us', title: 'Close, <em>always</em>', line: 'Forehead to forehead, the whole world goes quiet.' },
    { photo: 'columns', season: 'Quiet afternoons', title: 'Old pillars, <em>new promises</em>', line: 'Slow, sunny hours side by side.' },
    { photo: 'engage', frame: 'engage-arch', season: 'Celebrations', title: 'Better <em>together</em>', line: 'Dressed in joy, smiling for a lifetime.' },
  ],
  album: ['tube', 'river', 'mural', 'columns', 'engage'],
};
const VENUES = {
  home: { name: 'Panwala Residence', forText: 'Mehndi · Raas · Haldi', address: '35, Keval Nagar Society, Nr. Water Hills Residency, V.I.P. Road, Althan, Surat', query: 'Keval Nagar Society, VIP Road, Althan, Surat, Gujarat', mapLink: '' },
  farm: { name: 'Someshwar Farm', forText: 'Grahshanti · Wedding', address: 'Opp. Shreepad Park Arena, Nr. Pal Umra Bridge, T P 16, Pal, Surat', query: 'Someshwar Farm, Pal, Surat, Gujarat', mapLink: '' },
};
const EVENTS = [
  { id: 'mehndi', title: '<span class="nw">Mehfil<span class="hy">-</span>E<span class="hy">-</span></span><em>Mehndi</em>', name: 'Mehfil-E-Mehndi', wm: 'Mehndi', line: 'Beautiful patterns, endless laughter & memories in the making', start: '2027-01-29T13:00', hours: 4, venue: 'home', art: 'mehndi',
    bg: 'radial-gradient(120% 90% at 28% 35%,#46683c,#23392a 58%,#132016)', ink: '#f3ead2', acc: '#d9c27a' },
  { id: 'raas', title: 'Rhythm <em>&amp;</em> Raas', name: 'Rhythm & Raas', wm: 'Raas', line: 'Where the music is loud, the moves are wild & the memories are forever', start: '2027-01-29T20:00', hours: 4, venue: 'home', art: 'garba',
    bg: 'radial-gradient(120% 90% at 28% 35%,#353a96,#1b1d4a 58%,#0c0d27)', ink: '#f7eef6', acc: '#ff9cc2' },
  { id: 'haldi', title: 'Turmeric <em>Tales</em>', name: 'Turmeric Tales (Haldi)', wm: 'Haldi', line: 'Good vibes, golden smiles & haldi stains', start: '2027-01-30T10:00', hours: 3, venue: 'home', art: 'haldi',
    bg: 'radial-gradient(120% 90% at 28% 35%,#fbd35f,#eaa923 55%,#c7820c)', ink: '#3a2005', acc: '#7a3b0a' },
  { id: 'grah', title: 'Grah<em>shanti</em>', name: 'Grahshanti', wm: 'Shanti', line: 'The grace of the deities & planets for the harmonious married life', start: '2027-01-31T11:00', hours: 3, venue: 'farm', art: 'navagraha',
    bg: 'radial-gradient(120% 90% at 28% 35%,#cf5d2f,#9c3213 55%,#5f1b09)', ink: '#fcecd5', acc: '#f6c15a' },
  { id: 'wedding', title: 'The <em>Seven Vows</em>', name: 'The Seven Vows · Wedding', wm: 'Vivaah', line: 'Seven promises, two hearts, one forever. Liza & Krutarth take their pheras around the sacred fire.', start: '2027-01-31T19:30', hours: 4, venue: 'farm', art: 'agni', main: true,
    bg: 'radial-gradient(120% 90% at 28% 35%,#86203a,#4c0b19 55%,#25050e)', ink: '#f7ead0', acc: '#e9cf8a' },
];

/* THE INVITATION TEXT (used by the Lotus, Marigold and Moonlit designs; Royal Velvet has it in index.html) */
const INVITE = {
  bride: 'Liza', groom: 'Krutarth',
  brideParents: 'Mrs. Archana (Alpa) & Mr. Samir Pravinchandra Panwala',
  groomParents: 'Mrs. Nehal & Mr. Vinod G. Vaghela',
  ganesh: '॥ श्री गणेशाय नमः ॥',
  shloka: 'वक्रतुंड महाकाय सूर्यकोटि समप्रभः ।<br>निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
  bless: 'Shree Modheshwari Matay Namah · Shree Sainathay Namah',
  blessing: 'With the blessings of Shree Modheshwari Mata',
  lede: 'We solicit your gracious presence with family & friends on the auspicious occasion of the marriage of our daughter',
  quote: 'A shower of love & blessings brings on the joy of new beginnings',
  host: 'Samir Pravinchandra Panwala',
  hostAddress: '35, Keval Nagar Society, Nr. Water Hills Residency, V.I.P. Road, Althan, Surat',
  familyName: 'Panwala Family',
  phones: [['+919426152913', '94261 52913'], ['+919737729052', '97377 29052']],
  family: [
    ['Late Pravinchandra H. Panwala', 'Late Hemlata P. Panwala'],
    ['Manjulaben P. Panwala'],
    ['Mr. Rakesh P. Panwala', 'Mrs. Rekha R. Panwala'],
    ['Mr. Samir P. Panwala', 'Mrs. Archana (Alpa) S. Panwala'],
    ['Late Mr. Ashit S. Sheth', 'Heena A. Sheth'],
    ['Mr. Piyush N. Masalawala', 'Mrs. Bindi P. Masalawala'],
  ],
  kids: 'Jay, Mihir, Yomin',
  tahuko: [['Remember Marriage', 'Date'], ['You will not at all', 'Late'], ['Purify Amora', 'Gate'], ['We will do yours', 'Wait'], ['Come to us on occasion', 'Place']],
};
