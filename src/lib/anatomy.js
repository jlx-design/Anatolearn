export const REGIONS = [
  {
    id: 'upper_limb',
    name: 'Upper Limb',
    topics: [
      'Pectoral region', 'Axilla', 'Brachial plexus', 'Scapular region',
      'Arm — anterior compartment', 'Arm — posterior compartment', 'Cubital fossa',
      'Forearm — anterior compartment', 'Forearm — posterior compartment',
      'Wrist and hand', 'Palm of the hand', 'Dorsum of the hand', 'Upper limb joints',
    ],
  },
  {
    id: 'lower_limb',
    name: 'Lower Limb',
    topics: [
      'Gluteal region', 'Thigh — anterior compartment', 'Thigh — medial compartment',
      'Thigh — posterior compartment', 'Femoral triangle', 'Popliteal fossa',
      'Leg — anterior compartment', 'Leg — lateral compartment', 'Leg — posterior compartment',
      'Ankle and foot', 'Lower limb joints', 'Lumbosacral plexus',
    ],
  },
  {
    id: 'thorax',
    name: 'Thorax',
    topics: [
      'Thoracic wall', 'Intercostal spaces', 'Mediastinum', 'Heart and great vessels',
      'Lungs and pleura', 'Diaphragm',
    ],
  },
  {
    id: 'abdomen',
    name: 'Abdomen',
    topics: [
      'Anterior abdominal wall', 'Inguinal region', 'Peritoneal cavity',
      'Stomach and intestines', 'Liver, pancreas and spleen', 'Posterior abdominal wall',
      'Kidneys and suprarenal glands',
    ],
  },
  {
    id: 'pelvis_perineum',
    name: 'Pelvis & Perineum',
    topics: [
      'Pelvic walls', 'Pelvic floor', 'Pelvic organs', 'Internal iliac vessels',
      'Perineum', 'Anal canal',
    ],
  },
  {
    id: 'head_neck',
    name: 'Head & Neck',
    topics: [
      'Scalp and face', 'Parotid region', 'Triangles of the neck',
      'Cervical fascia and deep neck', 'Cranial nerves', 'Oral cavity and pharynx',
      'Orbit', 'Temporal and infratemporal regions',
    ],
  },
  {
    id: 'back',
    name: 'Back & Vertebral Column',
    topics: [
      'Superficial back muscles', 'Deep back muscles', 'Vertebral column',
      'Spinal cord and meninges', 'Spinal nerves',
    ],
  },
  {
    id: 'neuroanatomy',
    name: 'Neuroanatomy',
    topics: ['Brain', 'Spinal cord', 'Meninges', 'Cranial nerves', 'Major neural pathways'],
  },
  {
    id: 'histology',
    name: 'Histology & Embryology',
    topics: ['Histology', 'Embryology'],
  },
];

export const regionName = (id) => REGIONS.find((r) => r.id === id)?.name || id || 'General';

export const regionTopics = (id) => REGIONS.find((r) => r.id === id)?.topics || [];

export const DISSECTION_LAYERS = [
  { id: 'superficial', name: 'Superficial — skin and fascia removed' },
  { id: 'intermediate', name: 'Intermediate — superficial muscles displayed' },
  { id: 'deep', name: 'Deep — deep muscles and neurovascular bundles' },
  { id: 'skeletal', name: 'Skeletal — bones, joints and ligaments' },
  { id: 'organ_block', name: 'Organ block — viscera in situ' },
  { id: 'vessel_cast', name: 'Vessel cast / corrosion preparation' },
];

export const layerName = (id) => DISSECTION_LAYERS.find((layer) => layer.id === id)?.name || '';

export const PROGRAMMES = [
  'Medicine and Surgery',
  'Physiotherapy',
  'Dentistry',
  'Nursing',
  'Physician Assistantship',
  'Medical Laboratory Science',
  'Biomedical Science',
  'Pharmacy',
  'Other allied health programme',
];

export const LEVELS = ['100 Level', '200 Level', '300 Level', '400 Level', '500 Level', 'Postgraduate'];

export const IMAGE_CATEGORIES = [
  'Cadaveric dissection',
  'Anatomical illustration',
  'Bone photograph',
  'Muscle diagram',
  'Histological image',
  'Radiological image',
  'Cross-sectional image',
  'Clinical photograph',
];

export const STRUCTURE_CATEGORIES = [
  'Bone', 'Muscle', 'Nerve', 'Vessel', 'Organ', 'Joint', 'Ligament', 'Cartilage',
  'Space', 'Other',
];

export const ANATOMICAL_SYSTEMS = [
  'Skeletal', 'Muscular', 'Nervous', 'Cardiovascular', 'Respiratory',
  'Digestive', 'Urinary', 'Reproductive', 'Endocrine', 'Lymphatic', 'Integumentary',
];

export const DIFFICULTIES = [
  { id: 'basic', name: 'Basic' },
  { id: 'intermediate', name: 'Intermediate' },
  { id: 'advanced', name: 'Advanced' },
];

export const ACCESS_TIERS = [
  { id: 'free', name: 'Free' },
  { id: 'premium', name: 'Premium' },
];

export const difficultyName = (id) => DIFFICULTIES.find((d) => d.id === id)?.name || '';

export const EXAM_MODES = [
  { id: 'practice', name: 'Practice', hint: 'Unlimited attempts, feedback after submitting' },
  { id: 'timed', name: 'Timed spotter', hint: 'Countdown timer, auto-submits at zero' },
  { id: 'exam', name: 'Examination', hint: 'No guidance, results after submission' },
];

export const modeName = (id) => EXAM_MODES.find((m) => m.id === id)?.name || id;
