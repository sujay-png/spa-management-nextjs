import { ServiceItem } from "@/models/types";

export const mockServices: ServiceItem[] = [
  // ── Body Massage ──────────────────────────────────────────────────────────
  {
    id: "massage_classic_swedish",
    name: "CLASSIC SWEDISH THERAPY",
    category: "Body Massage",
    description:
      "Classic Swedish techniques create the ultimate experience of relaxation during this full body therapy which reduces tension, increases circulation and flexibility",
    options: [
      { duration: 60, price: 2200 },
      { duration: 90, price: 3300 },
      { duration: 120, price: 4000 },
    ],
  },
  {
    id: "massage_deep_tissue",
    name: "DEEP TISSUE THERAPY",
    category: "Body Massage",
    description:
      "Deep Tissue technique uses slow, deep guided strokes and firm pressure designed to relieve severe tension and reach below the superficial muscles, consistent pain and soreness in muscles",
    options: [
      { duration: 60, price: 2750 },
      { duration: 90, price: 4000 },
      { duration: 120, price: 5500 },
    ],
  },
  {
    id: "massage_aroma",
    name: "AROMA THERAPY",
    category: "Body Massage",
    description:
      "Aromatherapy is a powerful way to enhance the effectiveness of massage. It can calm the nerves, promote physical and emotional health, lift the spirits, and energize the body.",
    options: [
      { duration: 60, price: 2400 },
      { duration: 90, price: 3600 },
      { duration: 120, price: 4800 },
    ],
  },
  {
    id: "massage_balinese",
    name: "BALINESE THERAPY",
    category: "Body Massage",
    description:
      "The combination of technique, acupressure, Aroma Essential Oil and reflexology allows to work especially well on achy joints and muscle strains. It helps to ease sleep disorders, and many people find that the techniques are good for reducing stress and anxiety, and boosting a person's general sense of well-being.",
    options: [
      { duration: 60, price: 2750 },
      { duration: 90, price: 4000 },
      { duration: 120, price: 5500 },
    ],
  },
  {
    id: "massage_ira_signature",
    name: "IRA SIGNATURE THERAPY",
    category: "Body Massage",
    description:
      "Ira Signature simultaneously connects and revitalizes body, mind, heart and soul. Working at the core of our being, it calms, inspires and empowers us to create the life we desire. It nurtures us with healing and abundant blessings, improves all systems and organs, cleansing and detoxifying, brings harmony and balance.",
    options: [
      { duration: 60, price: 3000 },
      { duration: 90, price: 4500 },
    ],
  },
  {
    id: "massage_tandem",
    name: "TANDEM (FOURS HANDS) THERAPY",
    category: "Body Massage",
    description:
      "Tandem Therapy is a specialized therapy conducted by two therapists at a time. Use of targeted techniques to break down the build up of tissue around the muscles that cause pain, aches and inflammation, massage around long, slow sweeping movements will put the whole body into a state of relaxation",
    options: [
      { duration: 60, price: 4000 },
      { duration: 90, price: 5500 },
    ],
  },

  // ── Herbal Therapy ────────────────────────────────────────────────────────
  {
    id: "herbal_potli",
    name: "HERBAL POTLI",
    category: "Herbal Therapy",
    description:
      "Potli therapy is performed using heated herbal pouches. These are used to massage and provide heat to the whole body or specific areas like the lower back, neck and joints that helps to Reduces inflammation, Improves mobility & flexibility, Relieves pain, Stiffness in joints and Muscular spasms.",
    options: [
      { duration: 60, price: 3000 },
      { duration: 90, price: 4000 },
    ],
  },
  {
    id: "herbal_hot_stone",
    name: "HOT STONE THERAPY",
    category: "Herbal Therapy",
    description:
      "Hot stone therapy involves placing hot stones on several spots of the body. The power from the hot stones and warm herbal oil will balance the circulation of blood and improve your excretory system. This massage is suitable for those who are tired from hard work, insufficient sleep, and suffered from abnormal excretory system.",
    options: [
      { duration: 60, price: 3200 },
      { duration: 90, price: 4800 },
    ],
  },

  // ── Thai Therapy ──────────────────────────────────────────────────────────
  {
    id: "thai_traditional",
    name: "TRADITIONAL THAI THERAPY",
    category: "Thai Therapy",
    description:
      "Thai aroma massage blends East and West techniques. Thai-style deep massage with stretching is combined with sophisticated western-style. This Therapy slowly takes away the strain of the daily grind, revitalizes your energy and leaves you feeling totally relaxed and peaceful.",
    options: [
      { duration: 60, price: 2400 },
      { duration: 90, price: 3600 },
      { duration: 120, price: 4800 },
    ],
  },
  {
    id: "thai_bamboo",
    name: "BAMBOO THERAPY",
    category: "Thai Therapy",
    description:
      "Bamboo massage is yet another unusual type of holistic treatment. It is believed that bamboo massage has many healing properties which help to alleviate muscle tension; pain and ache; improve joint function; increase circulation and helps to enhance quality of sleep.",
    options: [
      { duration: 60, price: 4000 },
      { duration: 90, price: 5500 },
    ],
  },

  // ── Body Polishing ────────────────────────────────────────────────────────
  {
    id: "polishing_black_currant",
    name: "FULL BODY - Black Currant (Dry Skin)",
    category: "Body Polishing",
    description:
      "A popular body treatment that exfoliates and hydrates your skin, leaving it smooth, soft and glowing with a uniform tone across the body.",
    options: [{ duration: 60, price: 3500 }],
  },
  {
    id: "polishing_chocolate",
    name: "FULL BODY - Chocolate (Brightening and Nourishing)",
    category: "Body Polishing",
    description:
      "A popular body treatment that exfoliates and hydrates your skin, leaving it smooth, soft and glowing with a uniform tone across the body.",
    options: [{ duration: 60, price: 3500 }],
  },
  {
    id: "polishing_orange",
    name: "FULL BODY - Orange (De-tan)",
    category: "Body Polishing",
    description:
      "A popular body treatment that exfoliates and hydrates your skin, leaving it smooth, soft and glowing with a uniform tone across the body.",
    options: [{ duration: 60, price: 3500 }],
  },

  // ── Clean-Ups And Facial-Essential ─────────────────────────────────────────
  {
    id: "cleanup_watermelon",
    name: "WATERMELON",
    category: "Clean-Ups And Facial-Essential",
    description: "Clean-up for refreshed and nourished skin.",
    options: [{ duration: 30, price: 700 }],
  },
  {
    id: "cleanup_strawberry",
    name: "STRAWBERRY",
    category: "Clean-Ups And Facial-Essential",
    description: "Clean-up for refreshed and nourished skin.",
    options: [{ duration: 30, price: 800 }],
  },
  {
    id: "facial_hydra_dew",
    name: "HYDRA DEW (Dry & Dehydrated)",
    category: "Clean-Ups And Facial-Essential",
    description:
      "Moisturize and soothe your delicate and dry skin with comfort and protection.",
    options: [{ duration: 45, price: 1000 }],
  },
  {
    id: "facial_rejuvenating",
    name: "REJUVENATING (All skin type)",
    category: "Clean-Ups And Facial-Essential",
    description:
      "Revitalize to leave a supple skin by proper exfoliation and enhanced blood circulation.",
    options: [{ duration: 45, price: 1200 }],
  },
  {
    id: "facial_herbal_pearl",
    name: "HERBAL PEARL",
    category: "Clean-Ups And Facial-Essential",
    description:
      "A natural retreat for your skin from handpicked herbal ingredients.",
    options: [{ duration: 45, price: 2000 }],
  },

  // ── Facial-Premium And Signature ──────────────────────────────────────────
  {
    id: "facial_deep_pore",
    name: "DEEP PORE CLEANSING (Oily Skin)",
    category: "Facial-Premium And Signature",
    description:
      "Specially formulated with Larrea divaricata extract and Enantia chlorantha extract, softens oily skin resulting in a fresher complexion. Helps to control oil production, eliminate breakouts and, formulated with vitamins, anti-oxidants and natural herbs, to get a youthful skin.",
    options: [{ duration: 60, price: 2400 }],
  },
  {
    id: "facial_whitening",
    name: "WHITENING FACIAL (Dull & Uneven Skin Tone)",
    category: "Facial-Premium And Signature",
    description:
      "One of the most effective, fastest and safest approach to skin lightening by reducing Melanin formation. Contains broad-spectrum sun filters which minimize photo damage, promote even skin tone and reduce skin tanning on exposure to UV rays.",
    options: [{ duration: 60, price: 2500 }],
  },
  {
    id: "facial_herbal_gold",
    name: "HERBAL GOLD",
    category: "Facial-Premium And Signature",
    description:
      "A natural retreat for your skin from handpicked herbal ingredients which gives instant results.",
    options: [{ duration: 60, price: 3500 }],
  },

  // ── Quick Massage ─────────────────────────────────────────────────────────
  {
    id: "quick_foot_reflexology",
    name: "FOOT REFLEXOLOGY",
    category: "Quick Massage",
    description:
      "Stimulate and massage pressure points in legs to release the tension and relax tired legs.",
    options: [{ duration: 30, price: 1200 }],
  },
  {
    id: "quick_back",
    name: "BACK (without shower)",
    category: "Quick Massage",
    description:
      "A soothing massage using different kind of essential oils for relaxing and de-stressing.",
    options: [{ duration: 30, price: 1600 }],
  },
  {
    id: "quick_head_neck_shoulder",
    name: "HEAD, NECK & SHOULDER",
    category: "Quick Massage",
    description:
      "Relax, de-stress, revive, and renew the body with perfect massage strokes.",
    options: [{ duration: 30, price: 1300 }],
  },

  // ── Foot Spa ──────────────────────────────────────────────────────────────
  {
    id: "foot_classic_paraffin",
    name: "CLASSIC PARAFFIN WAX PEDICURE (Melon & Litchi)",
    category: "Foot Spa",
    description:
      "A soothing massage using different kind of essential oils for relaxing and de-stressing.",
    options: [{ duration: 45, price: 800 }],
  },
  {
    id: "foot_anti_oxidant",
    name: "ANTI-OXIDANT PEDICURE (Tangy Lemon)",
    category: "Foot Spa",
    description:
      "A soothing massage using different kind of essential oils for relaxing and de-stressing.",
    options: [{ duration: 60, price: 800 }],
  },
  {
    id: "foot_moisturizing_exotic",
    name: "MOISTURIZING EXOTIC PEDICURE (Berry)",
    category: "Foot Spa",
    description:
      "A soothing massage using different kind of essential oils for relaxing and de-stressing.",
    options: [{ duration: 60, price: 800 }],
  },
  {
    id: "foot_brightening_detan",
    name: "BRIGHTENING DE-TAN PEDICURE (Sheen)",
    category: "Foot Spa",
    description:
      "A soothing massage using different kind of essential oils for relaxing and de-stressing.",
    options: [{ duration: 60, price: 1200 }],
  },
  {
    id: "foot_destress_refreshment",
    name: "DE-STRESS REFRESHMENT (Mint)",
    category: "Foot Spa",
    description:
      "A soothing massage using different kind of essential oils for relaxing and de-stressing.",
    options: [{ duration: 60, price: 1000 }],
  },
];
