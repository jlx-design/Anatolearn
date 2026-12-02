// Real cadaveric photographs from the Bassett Collection (Stanford University, CC BY-SA 4.0),
// copied into the app's own Supabase storage.
export const MEDIA = 'https://yturkmopcxrbnkzfmcfx.supabase.co/storage/v1/object/public/public/media/';
export const HERO_PLATE = {
  src: `${MEDIA}8b05f0892_bassett_UDB0091004_photo.jpg`,
  caption: 'Left axilla · brachial plexus and axillary artery',
  region: 'Upper limb',
};
export const STRIP = [
  { src: `${MEDIA}bc9b15bdb_bassett_HDB0049001_photo.jpg`, label: 'Head & neck', title: 'Superficial structures, lateral' },
  { src: `${MEDIA}6043f5d36_bassett_TDB0117001_photo.jpg`, label: 'Thorax', title: 'Heart and great vessels' },
  { src: `${MEDIA}684ff43fa_bassett_ADB0138003_photo.jpg`, label: 'Abdomen', title: 'Abdominal organs in situ' },
  { src: `${MEDIA}12bb32798_bassett_HDB0013001_photo.jpg`, label: 'Neuroanatomy', title: 'Lateral view of the brain' },
  { src: `${MEDIA}1cd166c35_bassett_LDB0191007_photo.jpg`, label: 'Lower limb', title: 'Muscles of leg and foot' },
  { src: `${MEDIA}ed3d3b538_bassett_UDB0101001_photo.jpg`, label: 'Upper limb', title: 'Volar aspect of the hand' },
  { src: `${MEDIA}93fc82a71_bassett_BDB0213002_photo.jpg`, label: 'Back', title: 'Erector spinae' },
  { src: `${MEDIA}0435d18c5_bassett_TDB0123001_photo.jpg`, label: 'Thorax', title: 'Right lung, medial aspect' },
  { src: `${MEDIA}9abc17010_bassett_LDB0183002_photo.jpg`, label: 'Lower limb', title: 'Course of the sciatic nerve' },
  { src: `${MEDIA}e391344cb_bassett_ADB0149002_photo.jpg`, label: 'Abdomen', title: 'Kidneys and suprarenals' },
];
export const BENTO_PLATE = `${MEDIA}55dcfdbe4_bassett_TDB0119002_photo.jpg`;

// Purely illustrative station markers on the hero plate. They are numbered, never named,
// so the landing page makes no anatomical claim about what sits under each point.
export const HERO_PINS = [
  { n: 1, x: 34, y: 38 },
  { n: 2, x: 56, y: 52 },
  { n: 3, x: 47, y: 70 },
  { n: 4, x: 70, y: 33 },
];

export const STATION_SECONDS = 60;

export const INK = '#f7f4ee'; // page background (light)
export const BONE = '#14201d'; // primary text (dark ink)
// Display type: Inter, heavy and tightly set (the name is kept so the sections need no changes).
export const SERIF = { fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif", fontWeight: 650, letterSpacing: '-0.035em' };
