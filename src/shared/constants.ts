export const CATEGORIES = [
  'Animal Stories',
  'Rescue Stories',
  'Interesting Facts',
  'Education',
  'Science',
  'Technology',
  'Motivation',
  'Comedy',
  'History',
  'Mystery',
  'Gaming',
  'Travel',
  'Food',
  'Business',
  'Custom',
] as const;

export const LANGUAGES = [
  { name: 'Telugu', status: 'primary', native: 'తెలుగు' },
  { name: 'English', status: 'primary', native: 'English' },
  { name: 'Telugu-English mix', status: 'primary', native: 'Tenglish' },
  { name: 'Hindi', status: 'beta', native: 'हिन्दी' },
  { name: 'Tamil', status: 'beta', native: 'தமிழ்' },
  { name: 'Kannada', status: 'beta', native: 'ಕನ್ನಡ' },
  { name: 'Malayalam', status: 'beta', native: 'മലയാളം' },
] as const;

export const TELUGU_DIALECTS = [
  'Natural standard Telugu',
  'Telangana conversational Telugu',
  'Andhra conversational Telugu',
  'Casual Telugu',
  'Telugu with simple English words',
] as const;

export const DURATIONS = [15, 30, 40, 45, 50, 60] as const;

export const TONES = [
  'Emotional',
  'Funny',
  'Suspenseful',
  'Educational',
  'Motivational',
  'Cinematic',
  'Friendly',
  'Dramatic',
  'Natural human storytelling',
] as const;

export const AUDIENCES = [
  'General audience',
  'Teenagers',
  'Adults',
  'Students',
  'Families',
] as const;

export const HOOK_STYLES = [
  'Curiosity gap',
  'Question',
  'Surprising fact',
  'Emotional opening',
  'Bold statement',
  'Story opening',
] as const;

export const PLATFORMS = [
  'YouTube Shorts',
  'Instagram Reels',
  'Facebook Reels',
] as const;

export const VISUAL_STYLES = [
  'Realistic',
  'Cinematic',
  'Documentary',
  '3D animation',
  'Cartoon',
  'Anime-inspired original style',
  'Minimal motion graphics',
] as const;

export const USE_CASES = [
  'Animal rescue stories',
  'Interesting facts',
  'Educational videos',
  'Technology',
  'Motivation',
  'Comedy',
  'History',
  'Science',
  'Gaming',
  'Food',
  'Travel',
  'Mythology & fiction',
  'Business & finance education',
] as const;

export const GENERATION_LOADING_MESSAGES = [
  'Understanding your topic...',
  'Writing engaging hooks...',
  'Preparing your script...',
  'Building scene prompts...',
  'Optimizing the content package...',
] as const;

export const RESPONSIBLE_CREATOR_GUIDANCE = [
  'Use original scripts, visuals, and recordings you have permission to publish.',
  'Verify factual claims, dates, and numbers independently before posting.',
  'Never encourage or portray staged animal rescues or animal endangerment.',
  'Obtain proper licenses for background music, sound effects, and footage.',
  'Clearly label fictional, dramatized, or mythology-based stories as fiction.',
  'Avoid misleading titles, exaggerated claims, or deceptive thumbnails.',
  'Review AI-drafted Telugu scripts aloud so phrasing sounds natural for your region.',
  'Disclose realistic synthetic or altered media when required by platform policies.',
] as const;

export const DEFAULT_PLANS = [
  {
    slug: 'free',
    name: 'Free',
    audienceLabel: 'For exploring your first short-form workflows',
    monthlyPriceInr: '0.00',
    monthlyCredits: 5,
    maxBrandVoices: 1,
    isPopular: false,
    sortOrder: 0,
    isActive: true,
    features: [
      '5 content packages per month',
      'Standard generation',
      'Basic content templates',
      'Saved project history',
      'Copy and TXT export',
    ],
  },
  {
    slug: 'starter',
    name: 'Starter',
    audienceLabel: 'For solo creators publishing weekly shorts',
    monthlyPriceInr: '99.00',
    monthlyCredits: 50,
    maxBrandVoices: 2,
    isPopular: false,
    sortOrder: 1,
    isActive: true,
    features: [
      '50 content packages per month',
      'All supported languages & Telugu dialects',
      'Scene-by-scene visual prompts',
      'Voice-over scripts & pause markers',
      'Titles, descriptions & hashtag sets',
      'Full project history',
    ],
  },
  {
    slug: 'creator',
    name: 'Creator',
    audienceLabel: 'For growing channels with consistent schedules',
    monthlyPriceInr: '299.00',
    monthlyCredits: 200,
    maxBrandVoices: 5,
    isPopular: true,
    sortOrder: 2,
    isActive: true,
    features: [
      '200 content packages per month',
      'Advanced storytelling & safety modes',
      'Up to 5 Brand Voice profiles',
      'All 15 content templates',
      'Editorial retention & pacing plans',
      'TXT, Markdown, CSV & PDF/Print exports',
    ],
  },
  {
    slug: 'pro',
    name: 'Pro',
    audienceLabel: 'For high-output channels and small studios',
    monthlyPriceInr: '599.00',
    monthlyCredits: 500,
    maxBrandVoices: 15,
    isPopular: false,
    sortOrder: 3,
    isActive: true,
    features: [
      '500 content packages per month',
      'Everything included in Creator',
      'Up to 15 Brand Voice profiles',
      'Priority generation queue handling',
      'Early access to upcoming creator tools',
      'Dedicated support ticket priority',
    ],
  },
] as const;

export const GENERATED_IMAGES = {
  heroStudio: '/src/assets/images/hero_studio_showcase_1798174142907.jpg',
  demoDogScene: '/src/assets/images/demo_dog_rescue_scene_1798174141841.jpg',
  templateStorytelling: '/src/assets/images/template_storytelling_card_1798174143251.jpg',
  emptyPrism: '/src/assets/images/empty_state_creator_1798174143073.jpg',
} as const;
