export interface ProductReviewItem {
  id: string;
  rating: number;
  title: string;
  comment: string;
  reviewer_name: string;
  location: string;
  likes: number;
  dislikes: number;
  image_url: string | null;
  dateLabel: 'Today';
}

export interface ProductReviewsBundle {
  averageRating: number;
  totalRatings: number;
  totalReviews: number;
  starDistribution: Record<'5' | '4' | '3' | '2' | '1', number>;
  reviews: ProductReviewItem[];
}

type ReviewCategory =
  | 'luggage'
  | 'earbuds'
  | 'headphones'
  | 'smartwatch'
  | 'speaker'
  | 'projector'
  | 'trimmer'
  | 'fan'
  | 'cooker'
  | 'stove'
  | 'mixer'
  | 'chopper'
  | 'kettle'
  | 'cookware'
  | 'mobile'
  | 'beauty'
  | 'general';

const CATEGORY_KEYWORDS: Array<{ category: ReviewCategory; keywords: string[] }> = [
  {
    category: 'luggage',
    keywords: [
      'luggage', 'trolley', 'suitcase', 'strolley', 'cabin', 'check-in', 'checkin',
      'spinner', 'mokobara', 'safari', 'aristocrat', 'lumolite', 'urban jungle',
      'stark combo', 'vintage combo', 'rover combo', 'classic set of 3', 'transit',
      'teakwood', 'travelling bags', 'wheels'
    ]
  },
  {
    category: 'earbuds',
    keywords: ['airpods', 'earbud', 'buds', 'tws', 'nirvana', 'jbl tour', 'noise 3']
  },
  {
    category: 'headphones',
    keywords: ['headphone', 'rockerz']
  },
  {
    category: 'smartwatch',
    keywords: ['smart watch', 'smartwatch', 'colorfit', 'storm infinity', 'enigma']
  },
  {
    category: 'speaker',
    keywords: ['speaker', 'stone 1200', 'soundbar']
  },
  {
    category: 'projector',
    keywords: ['projector', 'beem']
  },
  {
    category: 'trimmer',
    keywords: ['trimmer', 'beard', 'shaver', 'bt3101']
  },
  {
    category: 'fan',
    keywords: ['fan', 'bldc', 'atomberg', 'ceiling']
  },
  {
    category: 'stove',
    keywords: ['stove', 'burner', 'hob', 'cooktop', 'induction']
  },
  {
    category: 'mixer',
    keywords: ['mixer', 'grinder', 'juicer', 'nutripro', 'smoothie']
  },
  {
    category: 'chopper',
    keywords: ['chopper', 'agaro delite']
  },
  {
    category: 'cooker',
    keywords: ['cooker', 'pressure', 'rice cooker', 'regal', 'svachh', 'multi cooker']
  },
  {
    category: 'kettle',
    keywords: ['kettle', 'thermosteel', 'water bottle', 'flask']
  },
  {
    category: 'cookware',
    keywords: ['cookware', 'nonstick', 'non stick', 'casserole', 'milton', 'nirlon', 'bergner', 'harmony combo', 'gift set', 'pan']
  },
  {
    category: 'mobile',
    keywords: ['phone', 'mobile', '5g', 'realme', 'poco', 'iqoo', 'samsung', 'iphone', 'vivo', 'oppo', 'oneplus', 'redmi', 'xiaomi', 'smartphone']
  },
  {
    category: 'beauty',
    keywords: ['cream', 'lotion', 'serum', 'face', 'skin', 'lakme', 'shampoo', 'makeup', 'lipstick']
  }
];

const REVIEWERS = [
  { name: 'Vikram Singh', city: 'Mumbai' },
  { name: 'Priya Sharma', city: 'New Delhi' },
  { name: 'Sneha Reddy', city: 'Hyderabad' },
  { name: 'Amit Verma', city: 'Bengaluru' },
  { name: 'Kunal Kapoor', city: 'Pune' },
  { name: 'Aditi Goel', city: 'Chandigarh' },
  { name: 'Meera Nair', city: 'Kochi' },
  { name: 'Rohan Malhotra', city: 'Jaipur' },
  { name: 'Pooja Hegde', city: 'Indore' },
  { name: 'राजेश कुमार', city: 'लखनऊ' },
  { name: 'अमित सिंह', city: 'वाराणसी' },
  { name: 'दीपक वर्मा', city: 'भोपाल' },
  { name: 'पूजा गुप्ता', city: 'आगरा' },
  { name: 'Ananya Sen', city: 'Kolkata' },
  { name: 'Arjun Patel', city: 'Ahmedabad' },
  { name: 'Neha Joshi', city: 'Nagpur' },
  { name: 'Saurabh Tiwari', city: 'Patna' },
  { name: 'Kavita Rao', city: 'Surat' }
];

const TITLES_5 = [
  'Simply awesome',
  'Mind-blowing purchase',
  'Terrific purchase',
  'Highly recommended',
  'Value for money!',
  'Must buy!',
  'Just wow',
  'शानदार प्रोडक्ट',
  'पैसा वसूल खरीदारी',
  'बहुत बढ़िया क्वालिटी'
];

const TITLES_4 = [
  'Very Good',
  'Good choice',
  'Nice product',
  'Satisfied customer',
  'Worth the price',
  'अच्छा प्रोडक्ट है',
  'बढ़िया खरीदारी'
];

const COMMENTS_BY_CATEGORY: Record<ReviewCategory, Array<(name: string) => string>> = {
  luggage: [
    (n) => `Super smooth 360° silent wheels on ${n}. Tested it on a family trip and the shell feels super strong yet lightweight.`,
    (n) => `Love the finish and spacious compartments in ${n}. The telescopic handle feels sturdy and the lock works smoothly.`,
    (n) => `Got ${n} delivered in 2 days! Original brand packaging, zero scratches, and zips glide effortlessly.`,
    (n) => `बहुत ही मजबूत और हल्का ट्रॉली सेट है! ${n} के पहिये बिल्कुल आवाज नहीं करते और अंदर काफी जगह है।`,
    (n) => `Used ${n} for both cabin and check-in flights. Scuff-resistant body held up great after baggage handling.`,
    (n) => `Best luggage deal I found online! ${n} looks super classy and the inner straps keep clothes neatly organized.`,
    (n) => `सफर के लिए ${n} एकदम परफेक्ट है। लॉक सिस्टम और हैंडल दोनों बहुत टिकाऊ हैं।`,
    (n) => `Lightweight, durable, and stylish color. ${n} exceeded expectations at this offer price.`
  ],
  earbuds: [
    (n) => `Crystal clear vocals and punchy bass on ${n}. Active noise cancellation blocks traffic noise cleanly during commute.`,
    (n) => `Battery backup on ${n} easily lasts 30+ hours with the charging case. Instant pairing right out of the box.`,
    (n) => `Call quality and mic clarity on ${n} are impressive even outdoors. Super comfortable fit for long hours.`,
    (n) => `शानदार साउंड क्वालिटी और जबरदस्त बेस! ${n} कानों में बहुत आराम से फिट होते हैं और बैटरी भी लंबी चलती है।`,
    (n) => `100% genuine sealed pack of ${n}. Touch controls are responsive and zero audio lag while gaming or watching videos.`,
    (n) => `इस कीमत में ${n} से बेहतर ईयरबड्स मिलना मुश्किल है। कनेक्टिविटी एकदम फास्ट है।`,
    (n) => `Sleek pocket-friendly case and rich stereo separation on ${n}. Definitely worth grabbing on this deal.`,
    (n) => `Fast charging gives hours of playback in just 10 minutes. Loving my ${n}!`
  ],
  headphones: [
    (n) => `Deep bass and super soft ear cushions on ${n}. Can wear them for hours without any ear fatigue.`,
    (n) => `ANC on ${n} cuts out fan and background noise remarkably well. Battery lasts almost a whole week.`,
    (n) => `Build quality of ${n} feels premium and sturdy. Dual pairing works seamlessly between phone and laptop.`,
    (n) => `बहुत ही दमदार साउंड और कम्फर्टेबल कुशन! ${n} का बैटरी बैकअप लाजवाब है।`,
    (n) => `Clear mic during office calls and rich soundstage for music. ${n} arrived in sealed pack.`,
    (n) => `इस ऑफर प्राइस पर ${n} पूरी तरह पैसा वसूल है।`
  ],
  smartwatch: [
    (n) => `Bright crisp display on ${n} even in direct sunlight! Smooth UI and Bluetooth calling is loud and clear.`,
    (n) => `Battery on ${n} easily runs 6–7 days on a single charge. Step tracking and heart rate readings are consistent.`,
    (n) => `Looks really premium on the wrist. ${n} has tons of watch faces and instant WhatsApp/call alerts.`,
    (n) => `डिस्प्ले बहुत ब्राइट है और ब्लूटूथ कॉलिंग साफ सुनाई देती है। ${n} दिखने में काफी स्टाइलिश है।`,
    (n) => `Comfortable silicone strap and accurate workout modes on ${n}. Great value at this offer price.`,
    (n) => `चार्जिंग बहुत फास्ट है और एक बार चार्ज करने पर ${n} कई दिन चलता है।`
  ],
  speaker: [
    (n) => `Room-filling loud sound with deep thumping bass on ${n}. Zero distortion even at full volume!`,
    (n) => `Solid rugged build and splash-proof finish on ${n}. Perfect for house parties and outdoor trips.`,
    (n) => `बहुत ही ताकतवर साउंड और बेस! ${n} की बैटरी पूरी पार्टी में आराम से चल जाती है।`,
    (n) => `Quick Bluetooth connection and impressive battery life on ${n}. Delivered fast in sealed packaging.`
  ],
  projector: [
    (n) => `Turns any white wall into a mini theatre! ${n} has sharp clarity, bright LED output, and built-in speaker is loud.`,
    (n) => `Easy Wi-Fi screen mirroring and HDMI setup on ${n}. Kids and family loved movie night at home.`,
    (n) => `घर की दीवार पर ही सिनेमा जैसा अनुभव! ${n} की पिक्चर क्वालिटी और ब्राइटनेस बहुत शानदार है।`,
    (n) => `Auto keystone adjustment on ${n} works smoothly and fan noise is very low. Totally worth it!`
  ],
  trimmer: [
    (n) => `Sharp skin-friendly stainless blades on ${n}. Trims evenly in a single pass without pulling hair.`,
    (n) => `Great battery backup and fast USB charging on ${n}. Multiple length settings make styling effortless.`,
    (n) => `बहुत ही स्मूथ ट्रिमिंग! ${n} से स्किन पर कोई कट या जलन नहीं होती और बैटरी भी बढ़िया चलती है।`,
    (n) => `Original sealed ${n} box received. Compact, easy to clean, and super quiet motor.`
  ],
  fan: [
    (n) => `Super silent BLDC motor on ${n} and the remote control makes speed & timer adjustment effortless.`,
    (n) => `High air delivery while saving up to 65% electricity! ${n} gloss finish looks modern in the bedroom.`,
    (n) => `बिना आवाज के बहुत तेज हवा देता है और बिजली की भी भारी बचत करता है। ${n} के साथ रिमोट बहुत काम का है।`,
    (n) => `Sleek LED speed indicator and inverter-friendly operation on ${n}. Very happy with the performance.`
  ],
  stove: [
    (n) => `Heavy-duty brass burners on ${n} give even blue flame and cook much faster. Toughened glass looks super sleek.`,
    (n) => `Sturdy pan supports hold heavy cookers easily on ${n}. Knobs rotate smoothly and cleaning takes seconds.`,
    (n) => `बहुत ही मजबूत टफन्ड ग्लास और बढ़िया ब्रास बर्नर! ${n} से किचन का लुक एकदम मॉडर्न हो गया।`,
    (n) => `Instant heating and responsive touch/knob control on ${n}. Delivered safely with zero damage.`,
    (n) => `गैस और बिजली दोनों की बचत करता है। ${n} की सफाई करना बहुत आसान है।`,
    (n) => `Solid build quality and reliable safety features on ${n}. Best kitchen upgrade at this price.`
  ],
  mixer: [
    (n) => `Powerful copper motor in ${n} grinds dry spices, chutneys, and smoothies smoothly in seconds.`,
    (n) => `Leak-proof stainless jars with tight lids on ${n}. Suction feet keep it stable on the kitchen counter.`,
    (n) => `बहुत ही ताकतवर मोटर है! ${n} मसाले और चटनी सेकंडों में बारीक पीस देता है।`,
    (n) => `Compact design, low vibration, and sharp stainless blades on ${n}. Great everyday kitchen helper.`
  ],
  chopper: [
    (n) => `Chops onions, tomatoes, and veggies in seconds without effort! ${n} stainless blades are razor sharp.`,
    (n) => `Easy to wash and sturdy bowl on ${n}. Saves so much prep time in the kitchen every day.`,
    (n) => `प्याज और सब्जियां कुछ ही सेकंड में बारीक कट जाती हैं। ${n} हर किचन के लिए जरूरी चीज है।`,
    (n) => `Smooth operation and compact storage on ${n}. Original product delivered quickly.`
  ],
  cooker: [
    (n) => `Thick heavy bottom on ${n} heats evenly on both gas and induction without burning food.`,
    (n) => `Safety valve and gasket on ${n} seal tightly and pressure builds fast. Cooks dal and rice in minutes.`,
    (n) => `बहुत ही मजबूत और भारी बेस वाला कुकर है! ${n} में खाना जल्दी बनता है और सीटी भी सही काम करती है।`,
    (n) => `Easy-grip cool-touch handles and spotless stainless finish on ${n}. Totally worth every rupee.`,
    (n) => `Received ${n} in brand-new sealed box. Perfect size and quality for daily family cooking.`,
    (n) => `गैस और इंडक्शन दोनों पर आराम से चलता है। ${n} की क्वालिटी एकदम भरोसेमंद है।`
  ],
  kettle: [
    (n) => `Boils water in just 2–3 minutes and keeps drinks hot for hours! ${n} stainless steel interior has zero plastic smell.`,
    (n) => `Auto shut-off safety works perfectly on ${n}. Great combo for tea, coffee, and office travel.`,
    (n) => `कुछ ही मिनटों में पानी उबाल देता है और थर्मोस्टील बोतल घंटों तक पानी गरम/ठंडा रखती है।`,
    (n) => `Sturdy hinge lid and sleek silver finish on ${n}. Super handy for daily use.`
  ],
  cookware: [
    (n) => `Non-stick coating on ${n} requires very little oil and cleans in one wipe. Very sturdy handles.`,
    (n) => `Food stays hot for hours in ${n} and even heat distribution prevents sticking.`,
    (n) => `बहुत ही बढ़िया कोटिंग और मजबूत क्वालिटी! ${n} में खाना चिपकता नहीं है और साफ करना आसान है।`,
    (n) => `Complete family set with great finishing. ${n} looks elegant on the dining table and kitchen shelf.`,
    (n) => `पूरी तरह से पैसा वसूल सेट है। पैकेजिंग भी बहुत सेफ थी।`,
    (n) => `Durable heavy-gauge base and smooth lids on ${n}. Happy with the fast delivery!`
  ],
  mobile: [
    (n) => `Camera clarity and smooth 120Hz display on ${n} feel truly flagship-grade. Zero lag in daily use.`,
    (n) => `5G speed and all-day battery backup on ${n} are impressive. Fast charger included in sealed box.`,
    (n) => `बहुत ही शानदार कैमरा और स्मूथ डिस्प्ले! ${n} की बैटरी आराम से पूरा दिन चलती है।`,
    (n) => `Original brand-new sealed box of ${n} delivered safely. Superb performance at this offer price.`
  ],
  beauty: [
    (n) => `Lightweight non-greasy formula in ${n} absorbs quickly and leaves skin soft and glowing.`,
    (n) => `100% genuine sealed pack of ${n}. Pleasant mild fragrance and gentle on sensitive skin.`,
    (n) => `बहुत ही अच्छा प्रोडक्ट है! ${n} लगाने के बाद चेहरा फ्रेश और ग्लोइंग दिखता है।`,
    (n) => `Using ${n} daily for skincare and noticing visible smoothness already. Fast delivery!`
  ],
  general: [
    (n) => `Excellent build quality and clean finishing on ${n}. Works smoothly right out of the box.`,
    (n) => `Super fast delivery and secure packaging for ${n}. Truly value for money at this deal price.`,
    (n) => `बहुत ही बढ़िया क्वालिटी और मजबूत बिल्ड! ${n} बिल्कुल फोटो जैसा ही मिला।`,
    (n) => `Very happy with ${n}. Reliable performance and genuine product received.`
  ]
};

function seededRng(seedStr: string) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function detectProductReviewCategory(productName: string, categoryName?: string): ReviewCategory {
  const haystack = `${productName || ''} ${categoryName || ''}`.toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      return entry.category;
    }
  }
  return 'general';
}

export function getProductReviewsBundle(product: {
  id?: string | number;
  name?: string;
  categoryName?: string;
  images?: string[];
  image?: string;
}): ProductReviewsBundle {
  const prodId = String(product?.id || 'product');
  const prodName = product?.name || 'Product';
  const shortName = prodName.split(' ').slice(0, 4).join(' ').trim();
  const category = detectProductReviewCategory(prodName, product?.categoryName);

  const rng = seededRng(`${prodId}::${prodName}`);

  const productImages = (Array.isArray(product?.images) && product.images.length > 0
    ? product.images
    : product?.image
    ? [product.image]
    : []
  ).filter((u) => u && !u.includes('via.placeholder.com'));

  // Deterministic rating summary unique per product
  const averageRating = Number((4.4 + Math.floor(rng() * 5) * 0.1).toFixed(1));
  const totalRatings = 1150 + Math.floor(rng() * 3200);
  const totalReviews = Math.max(120, Math.round(totalRatings * (0.18 + rng() * 0.08)));

  const star5 = Math.round(totalRatings * (0.64 + rng() * 0.08));
  const star4 = Math.round(totalRatings * (0.21 + rng() * 0.04));
  const star3 = Math.round(totalRatings * 0.06);
  const star2 = Math.round(totalRatings * 0.02);
  const star1 = Math.max(5, totalRatings - star5 - star4 - star3 - star2);

  // Shuffle reviewer pool & comment templates uniquely for this product
  const commentsPool = [...COMMENTS_BY_CATEGORY[category]];
  const reviewersPool = [...REVIEWERS];
  for (let i = commentsPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [commentsPool[i], commentsPool[j]] = [commentsPool[j], commentsPool[i]];
  }
  for (let i = reviewersPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [reviewersPool[i], reviewersPool[j]] = [reviewersPool[j], reviewersPool[i]];
  }

  const reviewCount = 12;
  const reviews: ProductReviewItem[] = [];

  for (let i = 0; i < reviewCount; i++) {
    const rRng = seededRng(`${prodId}::${prodName}::review::${i}`);
    const reviewer = reviewersPool[i % reviewersPool.length];
    const rating = rRng() > 0.28 ? 5 : 4;
    const titlePool = rating === 5 ? TITLES_5 : TITLES_4;
    const title = titlePool[Math.floor(rRng() * titlePool.length)];
    const commentFn = commentsPool[i % commentsPool.length];
    const comment = commentFn(shortName);

    const hasPhoto = productImages.length > 0 && (i === 0 || i === 2 || i === 5 || i === 8);
    const image_url = hasPhoto ? productImages[i % productImages.length] : null;

    reviews.push({
      id: `review-${prodId}-${i}`,
      rating,
      title,
      comment,
      reviewer_name: reviewer.name,
      location: `Certified Buyer, ${reviewer.city}`,
      likes: 12 + Math.floor(rRng() * 68),
      dislikes: Math.floor(rRng() * 5),
      image_url,
      dateLabel: 'Today'
    });
  }

  return {
    averageRating,
    totalRatings,
    totalReviews,
    starDistribution: {
      '5': star5,
      '4': star4,
      '3': star3,
      '2': star2,
      '1': star1
    },
    reviews
  };
}
