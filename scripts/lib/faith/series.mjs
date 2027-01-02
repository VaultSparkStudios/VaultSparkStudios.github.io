// The FAITH films by The Montage Showroom, and what is new in this part of the site.
// List only what is already public. When an episode comes out, add it here and rebuild: its page, the landing page and the reader all follow.
export const CHANNEL = 'https://www.youtube.com/@TheMontageShowroom';
export const EPISODES = [
  {
    number: 1, title: 'The First and the Last', book: 'REV', chapter: 1, from: 1, to: 20, date: '2026-12-31', video: '16puwwoul9c', image: 'film-revelation-1.webp',
    about: 'On Patmos, John hears a voice like a trumpet behind him. He turns and sees seven golden lamp stands, and Jesus Christ among them. He is told to write what he sees to seven churches.',
    // [seconds, what happens, first verse, last verse]
    guide: [[13, 'The revelation of Jesus Christ', 1, 3], [50, 'A greeting to the seven assemblies', 4, 6], [96, 'Coming with the clouds', 7, 8], [121, 'John on Patmos', 9, 11], [162, 'Among the golden lamp stands', 12, 16], [219, 'The First and the Last', 17, 18], [247, 'The mystery of the seven stars', 19, 20]],
  },
];
export const watch = (episode, seconds = 0) => `https://www.youtube.com/watch?v=${episode.video}${seconds ? `&t=${seconds}s` : ''}`;
export const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
export const day = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
/** Newest first. Each says what a reader can do now. */
export const UPDATES = [
  ['2027-01-02', 'Read in full screen, choose any verse with buttons, and put your verse on one of twelve backgrounds.', '/faith/cite/', 'Make a verse image'],
  ['2027-01-02', 'Six more translations, and a page that shows them side by side.', '/faith/compare/', 'Compare versions'],
  ['2026-12-31', 'Episode 1 of the FAITH series is out: all 20 verses of Revelation 1 on film.', '/faith/series/', 'See the series'],
];
