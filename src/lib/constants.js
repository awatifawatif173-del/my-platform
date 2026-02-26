// VIDEO FORMATS
export const VIDEO_FORMATS = {
  INSTAGRAM_TIKTOK: "instagram_tiktok", // Short-form vertical
  YOUTUBE_WIDE: "youtube_wide", // Long-form horizontal
};

// PLANS CONFIGURATION
export const PLANS = {
  // ============ INSTAGRAM / TIKTOK PLANS ============
  instagram_tiktok: [
    {
      id: "basic",
      name: "Basic",
      nameAr: "Basic",
      price: 175, // MAD per video
      currency: "MAD",
      maxMinutes: 1,
      minMinutes: 1,
      description: "Maximum 1 minute video",
      revisions: 1,
      deliveryTime: "48H",
      features: [
        "Basic video editing",
        "Cutting, sequencing, light adjustments",
        "Royalty-free background music",
        "1 revision included",
      ],
      isPopular: false,
      color: "#b5fe53",
    },
    {
      id: "standard",
      name: "Standard",
      nameAr: "Standard",
      price: 249, // MAD per video
      currency: "MAD",
      maxMinutes: 3,
      minMinutes: 1,
      description: "Maximum 3 minutes video",
      revisions: 2,
      deliveryTime: "48H",
      features: [
        "Clean editing (cutting, sequencing, smooth transitions)",
        "Standard transitions",
        "Music integration",
        "Animated text & stylish titles",
        "2 revisions",
      ],
      isPopular: true,
      color: "#b5fe53",
    },
    {
      id: "premium",
      name: "Premium",
      nameAr: "Premium",
      price: 399, // MAD per video
      currency: "MAD",
      maxMinutes: 5,
      minMinutes: 1,
      description: "Maximum 5 minutes cinematic video",
      revisions: 3,
      deliveryTime: "48H",
      features: [
        "Premium editing suite",
        "Dynamic jump cuts, zooms & motion transitions",
        "Premium SFX & Music + Audio Enhancement",
        "Custom motion graphics & professional animations",
        "3 revisions",
      ],
      isPopular: false,
      color: "#b5fe53",
    },
  ],

  // ============ YOUTUBE / WIDE SCREEN PLANS ============
  youtube_wide: [
    {
      id: "entertainment",
      name: "Standard",
      nameAr: "Standard",
      price: 599, // MAD per video
      currency: "MAD",
      maxMinutes: null,
      minMinutes: 8,
      description: "Minimum 8-minute video",
      revisions: 2,
      deliveryTime: "Depends on the project",
      features: [
        "Advanced editing",
        "Fast-paced, rhythmic editing with engaging music & SFX",
        "Professional music & SFX",
        "Pro animations + cinematic transitions",
        "2 revisions",
      ],
      isPopular: false,
      color: "#b5fe53",
    },
    {
      id: "luxury",
      name: "Premium",
      nameAr: "Premium",
      price: 990, // MAD per video
      currency: "MAD",
      maxMinutes: null,
      minMinutes: 8,
      description: "Minimum 8-minute video",
      revisions: 3,
      deliveryTime: "Depends on the project",
      features: [
        "Premium editing suite",
        "Elegant, cinematic editing with smooth transitions",
        "Luxury and cinematic SFX & Music",
        "Professional color grading",
        "Custom transitions",
        "3 revisions",
      ],
      isPopular: true,
      color: "#b5fe53",
    },
  ],
};

// PAYMENT METHODS
export const PAYMENT_METHODS = {
  BINANCE: "binance",
  CIH_BANK: "cih_bank",
};

// ORDER STATUSES
export const ORDER_STATUS = {
  PENDING: "pending",
  IN_PROGRESS: "in_progress",
  IN_REVIEW: "in_review",
  COMPLETED: "completed",
};

// PARTNERS
export const PARTNERS = [
  { id: "epoptique", name: "Epoptique", logo: "/partners/epoptique.png" },
  { id: "fff", name: "FFF", logo: "/partners/fff.png" },
  { id: "handell", name: "Handell", logo: "/partners/handell.png" },
  { id: "lakhdar", name: "Lakhdar", logo: "/partners/lakhdar.png" },
  { id: "multii", name: "Multii", logo: "/partners/multii.png" },
  { id: "persoo", name: "Persoo", logo: "/partners/persoo.png" },
];

// TESTIMONIALS
export const TESTIMONIALS = [
  {
    id: 1,
    name: "Client 1",
    role: "Influencer",
    rating: 5,
    text: "How was your overall experience working with Dash.ma's editors?",
    avatar: "/images/testimonial-1.jpg",
  },
  {
    id: 2,
    name: "Client 2",
    role: "YouTuber",
    rating: 5,
    text: "Influencer and has a big Moroccan YouTube channel",
    avatar: "/images/testimonial-2.jpg",
  },
  {
    id: 3,
    name: "Client 3",
    role: "Content Creator",
    rating: 5,
    text: "Shwiya mn clients dyalna f dash.ma",
    avatar: "/images/testimonial-3.jpg",
  },
];

// STATS
export const STATS = [
  { number: "1K+", label_key: "stats.edited_videos" },
  { number: "70+", label_key: "stats.editors_onboard" },
  { number: "800+", label_key: "stats.satisfied_clients" },
];

// PRICE CALCULATION LOGIC
export function calculatePrice(planId, format, videoMinutes) {
  const formatPlans = PLANS[format];
  if (!formatPlans) return 0;
  const plan = formatPlans.find((p) => p.id === planId);
  if (!plan) return 0;

  // Sum all video minutes
  const totalMinutes = Array.isArray(videoMinutes)
    ? videoMinutes.reduce((sum, m) => sum + parseFloat(m || 0), 0)
    : parseFloat(videoMinutes || 0);

  // For YouTube/Wide: price per project (single price)
  if (format === VIDEO_FORMATS.YOUTUBE_WIDE) {
    return plan.price;
  }

  // For Instagram/TikTok: price per video (number of videos)
  const videoCount = Array.isArray(videoMinutes) ? videoMinutes.length : 1;
  return plan.price * videoCount;
}
