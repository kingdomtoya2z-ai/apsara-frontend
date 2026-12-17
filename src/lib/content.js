/** Static marketing + safety content. Single source for pages and JSON-LD. */

import { CATEGORIES } from "./categories";

/** 8 FAQs - the set the home page renders in its accordion (and as JSON-LD). */
export const FAQS = [
  {
    question: "How do I find profiles near me?",
    answer:
      "Choose a category from the home page, then pick your state, city and area to see every active profile in that location. You can also use Search by Location to narrow things down to a specific locality.",
  },
  {
    question: "Are profiles reviewed before going live?",
    answer:
      "Yes. Every listing passes through a moderation review before it appears in search. Profiles that complete additional checks carry a Verified badge.",
  },
  {
    question: "How do I contact a profile?",
    answer:
      "Profile pages carry WhatsApp and Call buttons, plus a Telegram button when the advertiser shares a Telegram handle. WhatsApp opens a chat in the app, Telegram opens Telegram, and Call places a voice call. No account is needed to get in touch.",
  },
  {
    question: "Is my personal information safe?",
    answer:
      "We never sell your data. We do not ask for OTPs, passwords or bank details at any point. Always meet in a public place and tell a friend where you are going.",
  },
  {
    question: "How much does it cost to post an ad?",
    answer:
      "Posting a standard ad is free. Golden and Premium ads use coins for boosted visibility. You can top up coins over WhatsApp and we credit your account.",
  },
  {
    question: "Do you host reviews or ratings?",
    answer:
      "We are a classifieds directory, not an agency, so we do not host reviews or ratings. Your experience is between you and the person you contact.",
  },
  {
    question: "What if I have an issue with a profile?",
    answer:
      "Report the profile from its page or email us. Suspicious listings are removed, and we act on reports of harassment, scams and illegal content.",
  },
  {
    question: "How often are new profiles added?",
    answer:
      "New profiles are added every day across our covered cities. Ads are published after moderation, which usually takes a few hours.",
  },
];

/** Trust strip under the hero. Icon -> heading -> one line. */
export const TRUST_POINTS = [
  {
    title: "100% Free Ads",
    body: "Post your ad at no cost",
    tone: "brand",
  },
  {
    title: "Direct Contact",
    body: "Call or WhatsApp instantly",
    tone: "whatsapp",
  },
  {
    title: "Reviewed Profiles",
    body: "Checked before they go live",
    tone: "verified",
  },
  {
    title: "Safe & Private",
    body: "Your privacy matters to us",
    tone: "success",
  },
];

/** What-is-this-site explainer. */
export const FEATURES = [
  {
    title: "Post Free Ads",
    body: "Publish a profile with photos in minutes. No agency, no middleman, no commission.",
  },
  {
    title: "Reviewed Profiles",
    body: "Every listing passes a moderation review before it appears in search results.",
  },
  {
    title: "Connect Directly",
    body: "WhatsApp, Call and optional Telegram buttons connect you directly and discreetly.",
  },
];

/** Safety page sections - icon -> heading -> short explanation. */
export const SAFETY_SECTIONS = [
  {
    icon: "18plus",
    title: "18+ Only",
    body: "You must be 18 years or older to use this website. We verify your age before you continue.",
  },
  {
    icon: "respect",
    title: "Respect Everyone",
    body: "Be polite, be respectful, and never pressure anyone into anything.",
  },
  {
    icon: "ban",
    title: "No Illegal Content",
    body: "Do not post explicit, violent, or illegal content. Violations are removed immediately.",
  },
  {
    icon: "lock",
    title: "Protect Your Privacy",
    body: "Never share OTPs, passwords, or bank details with anyone you contact here.",
  },
  {
    icon: "alert",
    title: "Report Suspicious Activity",
    body: "See something wrong? Report the profile and our moderators will review it.",
  },
];

/** Scam-prevention accordion on the home page. */
export const SCAM_WARNINGS = [
  {
    category: "Payment Scams",
    description:
      "Never send advance payment by wire transfer, cryptocurrency, or gift cards. Payment is due on service delivery only.",
  },
  {
    category: "Identity Verification Scams",
    description:
      "Be cautious of requests for ID documents, passport photos, or sensitive papers. Our platform never requires these to browse.",
  },
  {
    category: "Deposit / Security Scams",
    description:
      "Requests for deposits or security fees are a common scam. No legitimate service needs an upfront security charge.",
  },
  {
    category: "Location Safety Tips",
    description:
      "Always meet in public places. Inform a trusted friend of your location. Use a video call to verify identity first.",
  },
  {
    category: "Photo Verification Scams",
    description:
      "Be suspicious of requests to send extra pictures to \"prove\" you are real. Scammers impersonate profiles.",
  },
  {
    category: "Trust Your Instincts",
    description:
      "If something feels off, it probably is. Report suspicious activity and stop contact with anyone who makes you uncomfortable.",
  },
];

/** Marquee strip. Offers mirror the original promotion. */
export const PROMO_MESSAGES = [
  "✦ Begin with 100 complimentary coins on sign-up",
  "✦ 40% extra coins on ₹500 — receive 700 instead of 500",
  "✦ 50% extra coins on ₹1000 — receive 1500 instead of 1000",
  "✦ Limited time — sign up and start with bonus coins today",
];

/** Long-form homepage SEO copy. */
export const HOME_INTRO = {
  heading: "India's Premier Destination for Dating & Social Connections",
  paragraphs: [
    "Welcome to apsara of india, a refined classifieds destination for dating, companionship and social connections across India. Whether you are in Mumbai, Delhi, Bengaluru or another major city, apsara of india brings together considered profiles in one elegant, easy-to-browse directory so you can find the company that suits your plans.",
  ],
  sections: [
    {
      icon: "✨",
      title: "The apsara of india Difference",
      points: [
        "A curated directory of profiles that are engaging, personable and thoughtfully presented, each chosen to make every meeting feel considered.",
        "For every occasion: a partner for a high-profile social evening, a companion to explore a new city with, or simply someone to share conversation and quality time.",
        "A diverse and refined range of profiles, from creative professionals to students and models, all with their own story and style.",
      ],
    },
    {
      icon: "🛡️",
      title: "Your Security and Privacy Are Paramount",
      points: [
        "At apsara of india, trust and discretion sit at the heart of the experience. Your safety and peace of mind come first.",
        "Every listing undergoes a moderation review before it goes live, so what you browse is presented responsibly.",
        "Confidentiality by design: we do not sell your data, and your contact details are never shared with third parties.",
      ],
    },
    {
      icon: "🤝",
      title: "A Seamless and Discreet Experience",
      points: [
        "Finding the right connection should feel effortless. Browse profiles, view photos and read descriptions that capture each person's personality. When you find a match, WhatsApp, Call and optional Telegram buttons connect you directly and discreetly.",
      ],
    },
  ],
  closing:
    "Explore the profiles on apsara of india and discover a more considered way to meet, connect and make plans across India.",
};

export { CATEGORIES };
