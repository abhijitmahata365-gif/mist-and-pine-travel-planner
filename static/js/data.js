// 1. CURATED 14 DESTINATIONS DATABASE
const DESTINATIONS = [
  // --- SILIGURI LOCAL (WITHIN ~10-15 KM RADIUS) ---
  {
    id: 1,
    name: "Bengal Safari (North Bengal Wild Animals Park)",
    zone: "Siliguri Local",
    vibe: "Wildlife & Tea",
    distanceKm: 8,
    distanceLabel: "8 km from Siliguri",
    duration: "2–3 hrs",
    cost: "₹100–₹300",
    bestTime: "Morning (9:00 AM – 11:30 AM)",
    highlights: ["Royal Bengal Tiger Safari", "Herbivore & Leopard Enclosures", "Sal Forest Canopy"],
    tip: "Closed on Mondays. Book the 9:30 AM mixed safari slot online early to spot tigers active before noon heat.",
    lat: 26.7824,
    lng: 88.4452,
    mapNode: "Sukna / Safari"
  },
  {
    id: 2,
    name: "Salugara Monastery (Tashi Gomang Stupa)",
    zone: "Siliguri Local",
    vibe: "Spiritual & Culture",
    distanceKm: 6,
    distanceLabel: "6 km from Siliguri",
    duration: "1 hr",
    cost: "Free",
    bestTime: "Late Afternoon (3:30 PM – 5:30 PM)",
    highlights: ["100-ft Tibetan Stupa", "5 Sacred Relics", "Prayer Wheels & Pine Courtyard"],
    tip: "Located right off Sevoke Road (NH10). Pair effortlessly with Bengal Safari just 2 km further north.",
    lat: 26.7681,
    lng: 88.4418,
    mapNode: "Sukna / Safari"
  },
  {
    id: 3,
    name: "ISKCON Temple Siliguri",
    zone: "Siliguri Local",
    vibe: "Spiritual & Culture",
    distanceKm: 5,
    distanceLabel: "5 km from Siliguri",
    duration: "1–1.5 hrs",
    cost: "Free",
    bestTime: "Evening Sandhya Aarti (6:30 PM)",
    highlights: ["Largest Radha-Krishna Center in North Bengal", "Lush Gardens", "Govinda's Satvik Prasadam"],
    tip: "Stay for the evening kirtan and grab wholesome vegetarian dinner at Govinda's restaurant inside the complex.",
    lat: 26.7371,
    lng: 88.4426,
    mapNode: "Siliguri"
  },
  {
    id: 4,
    name: "Mahananda Wildlife Sanctuary (Sukna Gate)",
    zone: "Siliguri Local",
    vibe: "Nature & Views",
    distanceKm: 11,
    distanceLabel: "11 km from Siliguri",
    duration: "2–3 hrs",
    cost: "₹100",
    bestTime: "Early Morning (6:30 AM – 9:30 AM)",
    highlights: ["240+ Migratory & Hornbill Species", "Terai-Dooars Foothill Forest", "Elephant Corridor"],
    tip: "Entry permits are issued at the Sukna Forest Checkpost on Hill Cart Road. Carry binoculars for hornbills.",
    lat: 26.7915,
    lng: 88.3631,
    mapNode: "Sukna / Safari"
  },
  {
    id: 5,
    name: "Madhuban Park & Sukna Forest Trail",
    zone: "Siliguri Local",
    vibe: "Nature & Views",
    distanceKm: 12,
    distanceLabel: "12 km from Siliguri",
    duration: "1.5 hrs",
    cost: "₹20",
    bestTime: "Morning or Sunset (4:00 PM – 5:30 PM)",
    highlights: ["Army-Maintained Eco Park", "Towering Sal & Teak Trees", "DHR Toy Train Tracks Nearby"],
    tip: "Walk across to the historic Sukna DHR Toy Train station platform for vintage steam-engine photos.",
    lat: 26.7938,
    lng: 88.3649,
    mapNode: "Sukna / Safari"
  },

  // --- SCENIC FOOTHILLS & SHORT DRIVES (20-50 KM) ---
  {
    id: 6,
    name: "Sevoke Coronation Bridge & Sevokeshwari Kali Mandir",
    zone: "Foothills & Tea Towns",
    vibe: "Nature & Views",
    distanceKm: 22,
    distanceLabel: "22 km from Siliguri",
    duration: "1.5 hrs",
    cost: "Free",
    bestTime: "Morning (8:00 AM – 10:30 AM)",
    highlights: ["1937 Baghpool Arch Bridge", "Emerald Teesta River Gorge", "Cliffside Kali Temple"],
    tip: "Stop at the viewpoint pull-out just before the bridge for dramatic photos of the Teesta emerging from the hills.",
    lat: 26.8797,
    lng: 88.4721,
    mapNode: "Sevoke / Gajoldoba"
  },
  {
    id: 7,
    name: "Gajoldoba Teesta Barrage & Wetland",
    zone: "Foothills & Tea Towns",
    vibe: "Nature & Views",
    distanceKm: 26,
    distanceLabel: "26 km from Siliguri",
    duration: "2–3 hrs",
    cost: "Free (Boat ₹150)",
    bestTime: "Sunrise or Winter Morning (Nov–Feb)",
    highlights: ["Country Boating on Teesta Reservoir", "Himalayan Backdrop on Clear Days", "Fresh River Fish Fry"],
    tip: "Try local fried Teesta boroli fish at the lakeside shacks after a quiet 30-minute country boat ride.",
    lat: 26.7568,
    lng: 88.5878,
    mapNode: "Sevoke / Gajoldoba"
  },
  {
    id: 8,
    name: "Dudhia & Balason River Valley",
    zone: "Foothills & Tea Towns",
    vibe: "Nature & Views",
    distanceKm: 23,
    distanceLabel: "23 km from Siliguri",
    duration: "2 hrs",
    cost: "Free",
    bestTime: "Late Morning to Afternoon",
    highlights: ["Pebble Riverbed Picnic Spot", "Scenic Bridge en route to Mirik", "Momo & Wai-Wai Stalls"],
    tip: "Ideal mid-way refreshment halt on the Siliguri–Mirik highway; avoid stepping into deep currents during monsoon.",
    lat: 26.8174,
    lng: 88.2483,
    mapNode: "Mirik"
  },
  {
    id: 9,
    name: "Kurseong (Eagle's Crag, Makaibari & Dow Hill)",
    zone: "Foothills & Tea Towns",
    vibe: "Wildlife & Tea",
    distanceKm: 47,
    distanceLabel: "47 km from Siliguri",
    duration: "Half / Full Day",
    cost: "₹50–₹200",
    bestTime: "Morning (9:00 AM – 2:00 PM)",
    highlights: ["Makaibari Organic Tea Factory Tour", "Eagle's Crag Kanchenjunga View", "Misty Dow Hill Pine Forest"],
    tip: "Take the scenic Rohini Toll Road uphill from Siliguri to cut travel time to just 1 hr 15 mins.",
    lat: 26.8821,
    lng: 88.2789,
    mapNode: "Kurseong"
  },
  {
    id: 10,
    name: "Mirik (Sumendu Lake & Bokar Monastery)",
    zone: "Foothills & Tea Towns",
    vibe: "Nature & Views",
    distanceKm: 49,
    distanceLabel: "49 km from Siliguri",
    duration: "Half / Full Day",
    cost: "₹50–₹150",
    bestTime: "Morning to Sunset",
    highlights: ["1.25 km Sumendu Lake Boating", "Dhupi Pine Promenade", "Thurbo Tea Estate & Bokar Gompa"],
    tip: "Walk across the Indreni Pull (rainbow footbridge) to the pine forest side and hike up to Bokar Monastery.",
    lat: 26.8855,
    lng: 88.1818,
    mapNode: "Mirik"
  },

  // --- DARJEELING & OFFBEAT HILL GEMS (65-80 KM) ---
  {
    id: 11,
    name: "Darjeeling Mall Road, Chowrasta & Observatory Hill",
    zone: "Darjeeling & Offbeat",
    vibe: "Spiritual & Culture",
    distanceKm: 68,
    distanceLabel: "68 km from Siliguri",
    duration: "Evening / Half Day",
    cost: "Free",
    bestTime: "Late Afternoon & Evening",
    highlights: ["Pedestrian Chowrasta Square", "Glenary's Bakery & Keventer's Terrace", "Mahakal Temple Walk"],
    tip: "Grab hot chocolate and bacon platter at Keventer's upper deck facing the Singalila range before sunset.",
    lat: 27.0439,
    lng: 88.2683,
    mapNode: "Darjeeling"
  },
  {
    id: 12,
    name: "Tiger Hill, Batasia Loop & Ghoom Monastery",
    zone: "Darjeeling & Offbeat",
    vibe: "Nature & Views",
    distanceKm: 65,
    distanceLabel: "65 km from Siliguri",
    duration: "4 hrs",
    cost: "₹50–₹200 (Toy Train ₹1,000–₹1,500)",
    bestTime: "Pre-Dawn (4:00 AM for Tiger Hill Sunrise)",
    highlights: ["Golden Sunrise on Mt. Kanchenjunga", "360° Spiral Toy Train Loop", "Old Ghoom Maitreya Buddha"],
    tip: "Book Tiger Hill vehicle entry coupons the previous afternoon in Darjeeling; layer up with heavy woolens.",
    lat: 26.9949,
    lng: 88.2847,
    mapNode: "Ghoom"
  },
  {
    id: 13,
    name: "Lamahatta Eco Park & Tinchuley Viewpoint",
    zone: "Darjeeling & Offbeat",
    vibe: "Nature & Views",
    distanceKm: 72,
    distanceLabel: "72 km from Siliguri",
    duration: "Half / Full Day",
    cost: "₹20",
    bestTime: "Morning (8:30 AM – 12:30 PM)",
    highlights: ["Sacred Mountain Lake Hike", "Colorful Prayer Flags in Dhupi Pines", "Teesta–Rangeet Confluence View"],
    tip: "Located on the Darjeeling–Kalimpong road (23 km from Darjeeling). Ideal for peaceful village homestays.",
    lat: 27.0537,
    lng: 88.3496,
    mapNode: "Lamahatta"
  },
  {
    id: 14,
    name: "Lepchajagat & Jorpokhri",
    zone: "Darjeeling & Offbeat",
    vibe: "Nature & Views",
    distanceKm: 75,
    distanceLabel: "75 km from Siliguri",
    duration: "Half Day",
    cost: "₹20",
    bestTime: "Clear Morning (7:00 AM – 11:00 AM)",
    highlights: ["Dense Moss-Draped Cedar Forest", "Twin Salamander Lakes (Jorpokhri)", "Unobstructed Kanchenjunga"],
    tip: "Sits right between Mirik and Ghoom—perfect en-route stop if you travel via the Mirik–Simana–Sukhia Pokhri route.",
    lat: 27.0114,
    lng: 88.2039,
    mapNode: "Ghoom"
  }
];

const CIRCUIT_TEMPLATES = {
  1: [
    {
      day: 1,
      title: "Siliguri Local 10–15 km Nature, Wildlife & Spiritual Loop",
      routeNote: "Hill Cart Rd -> Sukna Forest (11 km) -> Salugara Stupa (6 km) -> Sevoke Rd -> ISKCON (5 km)",
      distanceTotal: "~38 km round-trip (all within 12 km radius of Siliguri)",
      slots: [
        { time: "07:30 AM – 10:30 AM", spot: "Mahananda Wildlife Sanctuary & Madhuban Park (Sukna)", detail: "Collect forest entry permit at Sukna Gate (11 km from Siliguri). Walk the Sal forest trail and visit historic Sukna DHR Toy Train station." },
        { time: "11:00 AM – 01:30 PM", spot: "Bengal Safari & Salugara Monastery", detail: "Take the mixed tiger & herbivore safari at Bengal Safari (8 km), followed by peaceful prayer-wheel circumambulation at the 100-ft Salugara Stupa." },
        { time: "02:00 PM – 03:30 PM", spot: "Lunch Break: Sevoke Road / City Centre", detail: "Enjoy authentic Nepali thali or steaming chicken/veg momos at Sevoke Road eateries." },
        { time: "05:30 PM – 07:30 PM", spot: "ISKCON Temple Siliguri Evening Aarti", detail: "Experience the grand Sandhya Aarti and serene temple gardens before concluding your local loop." }
      ]
    }
  ],
  2: [
    {
      day: 1,
      title: "Siliguri Foothills -> Dudhia -> Mirik Lake & Tea Estates",
      routeNote: "Siliguri -> Dudhia Valley (23 km) -> Mirik Sumendu Lake (49 km)",
      distanceTotal: "~52 km uphill (2 hrs drive)",
      slots: [
        { time: "08:30 AM – 10:30 AM", spot: "Dudhia & Balason River Valley Halt", detail: "Drive past Matigara tea estates to Dudhia riverside bridge for mountain views and hot tea/momos." },
        { time: "11:30 AM – 03:30 PM", spot: "Mirik Sumendu Lake & Dhupi Pine Forest", detail: "Boat on Sumendu Lake, cross the Indreni rainbow footbridge, and walk under towering Japanese cedars." },
        { time: "04:00 PM – 06:00 PM", spot: "Bokar Monastery & Thurbo Tea Viewpoint", detail: "Visit golden-roofed Bokar Ngedon Chokhor Ling Monastery overlooking Mirik valley." }
      ]
    },
    {
      day: 2,
      title: "Mirik -> Kurseong Tea Gardens -> Rohini Road Return",
      routeNote: "Mirik -> Kurseong / Makaibari (32 km) -> Rohini Toll Road -> Siliguri (47 km)",
      distanceTotal: "~79 km circuit",
      slots: [
        { time: "09:00 AM – 12:30 PM", spot: "Kurseong: Makaibari Tea Estate & Eagle's Crag", detail: "Tour the world's first organic tea factory (founded 1859) and catch panoramic Teesta/plains views from Eagle's Crag." },
        { time: "01:30 PM – 03:30 PM", spot: "Dow Hill Forest & Margaret's Deck", detail: "Enjoy misty pine trails at Dow Hill followed by tea-tasting lunch overlooking terraced slopes at Margaret's Deck." },
        { time: "04:00 PM – 05:30 PM", spot: "Descent via Scenic Rohini Road to Siliguri", detail: "Smooth, wide hairpin descent with sunset views over the Mahananda plains." }
      ]
    }
  ],
  3: [
    {
      day: 1,
      title: "Siliguri Arrival -> Sukna / Safari -> Climb to Darjeeling via Rohini",
      routeNote: "Hub -> Bengal Safari / Salugara -> Rohini Road -> Kurseong -> Darjeeling (68 km)",
      distanceTotal: "~76 km (3.5 hrs drive + stops)",
      slots: [
        { time: "08:30 AM – 11:00 AM", spot: "Siliguri Local Kickoff: Salugara Monastery & Bengal Safari", detail: "Quick morning visit within 8 km of Siliguri before ascending into the hills." },
        { time: "12:30 PM – 02:00 PM", spot: "Kurseong Tea Stop (Makaibari / Margaret's Deck)", detail: "Break your climb via Rohini Road with fresh first-flush Darjeeling tea and lunch." },
        { time: "04:30 PM – 07:30 PM", spot: "Darjeeling Mall Road, Chowrasta & Heritage Cafes", detail: "Evening stroll at Chowrasta Square; dinner at Glenary's or Kunga Restaurant." }
      ]
    },
    {
      day: 2,
      title: "Tiger Hill Sunrise, DHR Toy Train Loop & Darjeeling Classics",
      routeNote: "Darjeeling -> Tiger Hill (11 km) -> Batasia Loop & Ghoom (7 km) -> Town",
      distanceTotal: "~28 km local hill loop",
      slots: [
        { time: "04:00 AM – 06:30 AM", spot: "Tiger Hill Kanchenjunga Sunrise (2,590m)", detail: "Witness first golden rays hitting Mt. Kanchenjunga and Makalu peaks." },
        { time: "07:00 AM – 09:00 AM", spot: "Batasia Loop & Old Ghoom Monastery", detail: "Marvel at the 360-degree DHR railway spiral and the 15-ft Maitreya Buddha statue." },
        { time: "11:00 AM – 04:00 PM", spot: "DHR Joyride, HMI Zoo & Observatory Hill", detail: "Ride the UNESCO World Heritage steam/diesel Toy Train to Ghoom and walk up to Mahakal Temple." }
      ]
    },
    {
      day: 3,
      title: "Offbeat Lamahatta Pine Forest -> Sevoke Bridge -> Siliguri Return",
      routeNote: "Darjeeling -> Lamahatta (23 km) -> Teesta Bazar -> Sevoke Coronation Bridge -> Siliguri",
      distanceTotal: "~85 km scenic river-gorge return",
      slots: [
        { time: "08:30 AM – 11:30 AM", spot: "Lamahatta Eco Park & Tinchuley Viewpoint", detail: "Walk through prayer-flag-lined pine forests to the sacred mountain pond." },
        { time: "01:30 PM – 03:00 PM", spot: "Sevoke Coronation Bridge & Kali Mandir", detail: "Descend along the emerald Teesta River valley via NH10, pausing at Baghpool." },
        { time: "04:30 PM", spot: "Drop-off at Siliguri / NJP / Bagdogra (IXB)", detail: "Arrive back at plains hub with buffer time for evening trains or flights." }
      ]
    }
  ],
  5: [
    {
      day: 1,
      title: "Siliguri Local Loop (Bengal Safari, Salugara & Gajoldoba Wetland)",
      routeNote: "Siliguri -> Salugara (6 km) -> Bengal Safari (8 km) -> Gajoldoba Barrage (26 km)",
      distanceTotal: "~58 km plains & wetland circuit",
      slots: [
        { time: "08:30 AM – 12:30 PM", spot: "Bengal Safari & Salugara Stupa", detail: "Morning wildlife safari and Tibetan stupa visit right on Siliguri's edge." },
        { time: "02:30 PM – 05:30 PM", spot: "Gajoldoba Teesta Barrage Boating & Sunset", detail: "Country boat ride across Teesta wetland with Himalayan foothills backdrop." }
      ]
    },
    {
      day: 2,
      title: "Siliguri -> Dudhia -> Mirik Lake -> Lepchajagat -> Darjeeling",
      routeNote: "Siliguri -> Dudhia (23 km) -> Mirik (49 km) -> Lepchajagat -> Darjeeling (88 km)",
      distanceTotal: "~88 km western scenic route",
      slots: [
        { time: "09:00 AM – 01:00 PM", spot: "Dudhia River Valley & Mirik Sumendu Lake", detail: "Scenic riverside drive to Mirik for lakeside strolls and Bokar Monastery." },
        { time: "02:30 PM – 04:30 PM", spot: "Lepchajagat & Jorpokhri Cedar Forest", detail: "Quiet mist-covered pine forest trail on the way into Darjeeling." }
      ]
    },
    {
      day: 3,
      title: "Tiger Hill Sunrise, Batasia Loop, Toy Train & Chowrasta",
      routeNote: "Tiger Hill -> Ghoom -> Darjeeling Town",
      distanceTotal: "~28 km",
      slots: [
        { time: "04:00 AM – 09:00 AM", spot: "Tiger Hill, Batasia Loop & Ghoom Monastery", detail: "Classic Kanchenjunga sunrise and heritage railway loop." },
        { time: "11:00 AM – 06:00 PM", spot: "Happy Valley Tea Estate, Observatory Hill & Mall Road", detail: "Tea tasting and colonial heritage walk along Chowrasta." }
      ]
    },
    {
      day: 4,
      title: "Offbeat Village Day: Lamahatta Eco Park & Tinchuley Homestay",
      routeNote: "Darjeeling -> Lamahatta (23 km) -> Tinchuley (28 km)",
      distanceTotal: "~30 km",
      slots: [
        { time: "09:30 AM – 01:30 PM", spot: "Lamahatta Sacred Lake & Pine Trail", detail: "Slow-paced eco-tourism walk surrounded by towering Dhupi pines." },
        { time: "02:30 PM – 06:00 PM", spot: "Tinchuley Orange Orchards & Teesta Confluence", detail: "Enjoy organic village lunch and panoramic views of Kalimpong hills." }
      ]
    },
    {
      day: 5,
      title: "Tinchuley -> Sevoke Coronation Bridge -> ISKCON Siliguri",
      routeNote: "Tinchuley -> Teesta Bazar -> Sevoke (22 km from Siliguri) -> Siliguri",
      distanceTotal: "~68 km",
      slots: [
        { time: "09:30 AM – 12:30 PM", spot: "Sevoke Coronation Bridge & Sevokeshwari Temple", detail: "Dramatic river gorge stopover as you exit the hills." },
        { time: "02:30 PM – 05:00 PM", spot: "ISKCON Temple Siliguri & Hong Kong Market", detail: "Final spiritual stop and souvenir shopping before departure." }
      ]
    }
  ],
  7: [
    {
      day: 1,
      title: "Siliguri 15 km Local Circuit (Sukna, Bengal Safari, Salugara & ISKCON)",
      routeNote: "Siliguri -> Sukna (11 km) -> Bengal Safari (8 km) -> Salugara (6 km) -> ISKCON (5 km)",
      distanceTotal: "~38 km",
      slots: [
        { time: "07:30 AM – 01:00 PM", spot: "Mahananda Sanctuary, Madhuban Park & Bengal Safari", detail: "Complete North Bengal Terai forest & wildlife immersion." },
        { time: "03:30 PM – 07:00 PM", spot: "Salugara Stupa & ISKCON Evening Aarti", detail: "Peaceful monastery and temple evening in Siliguri." }
      ]
    },
    {
      day: 2,
      title: "Wetland & River Gorge Day: Gajoldoba & Sevoke Coronation Bridge",
      routeNote: "Siliguri -> Gajoldoba (26 km) -> Sevoke Bridge (22 km) -> Kurseong (47 km)",
      distanceTotal: "~72 km",
      slots: [
        { time: "07:30 AM – 11:30 AM", spot: "Gajoldoba Teesta Barrage Birding & Boating", detail: "Morning boat ride and river-fish breakfast." },
        { time: "01:00 PM – 05:30 PM", spot: "Sevoke Bridge -> Climb to Kurseong (Makaibari)", detail: "Ascend into the Queen of the Hills' quieter tea town." }
      ]
    },
    {
      day: 3,
      title: "Kurseong Tea Trails -> Mirik Lake -> Lepchajagat",
      routeNote: "Kurseong -> Mirik (32 km) -> Lepchajagat (28 km)",
      distanceTotal: "~60 km",
      slots: [
        { time: "09:00 AM – 01:30 PM", spot: "Eagle's Crag & Mirik Sumendu Lake", detail: "Boating and pine promenade walk at Mirik." },
        { time: "03:00 PM – 05:30 PM", spot: "Jorpokhri & Lepchajagat Forest Stay", detail: "Overnight in a misty cedar-forest homestay." }
      ]
    },
    {
      day: 4,
      title: "Tiger Hill Sunrise, Ghoom & Darjeeling Heritage",
      routeNote: "Lepchajagat -> Tiger Hill -> Ghoom -> Darjeeling",
      distanceTotal: "~32 km",
      slots: [
        { time: "04:00 AM – 09:30 AM", spot: "Tiger Hill, Batasia Loop & Ghoom Monastery", detail: "Early Kanchenjunga sunrise and toy train loop." },
        { time: "11:30 AM – 06:30 PM", spot: "Darjeeling Mall Road, Observatory Hill & Glenary's", detail: "Explore colonial Darjeeling at a relaxed pace." }
      ]
    },
    {
      day: 5,
      title: "Darjeeling Toy Train Joyride & Tea Garden Immersion",
      routeNote: "Darjeeling Town Local",
      distanceTotal: "~15 km",
      slots: [
        { time: "10:00 AM – 12:00 PM", spot: "DHR Steam Joyride (Darjeeling–Ghoom–Darjeeling)", detail: "Iconic UNESCO heritage narrow-gauge train experience." },
        { time: "02:00 PM – 05:00 PM", spot: "Happy Valley Tea Estate & Peace Pagoda", detail: "Guided tea plucking & processing tour." }
      ]
    },
    {
      day: 6,
      title: "Lamahatta Eco Park, Tinchuley & Kalimpong Deolo Hills",
      routeNote: "Darjeeling -> Lamahatta (23 km) -> Kalimpong (50 km)",
      distanceTotal: "~55 km",
      slots: [
        { time: "09:00 AM – 01:00 PM", spot: "Lamahatta Pine Forest & Tinchuley Viewpoint", detail: "Hike to the sacred hilltop lake." },
        { time: "02:30 PM – 06:00 PM", spot: "Kalimpong Deolo Hill & Morgan House", detail: "Cross Teesta Bazar up to Kalimpong's flower nurseries and viewpoint." }
      ]
    },
    {
      day: 7,
      title: "Kalimpong -> Teesta Valley -> Siliguri / NJP / IXB Departure",
      routeNote: "Kalimpong -> Sevoke -> Siliguri (66 km)",
      distanceTotal: "~66 km",
      slots: [
        { time: "09:00 AM – 11:00 AM", spot: "Durpin Monastery & Cactus Nursery", detail: "Morning views over the Teesta valley before descending." },
        { time: "12:30 PM – 03:00 PM", spot: "Return via Sevoke Rd to Siliguri / NJP / IXB", detail: "Smooth highway transfer back to your departure hub." }
      ]
    }
  ]
};

const SVG_NODES = [
  { name: "NJP / IXB", x: 80, y: 195, key: "Siliguri" },
  { name: "Siliguri", x: 210, y: 195, key: "Siliguri" },
  { name: "Sukna / Safari", x: 340, y: 185, key: "Sukna / Safari" },
  { name: "Sevoke / Gajoldoba", x: 360, y: 222, key: "Sevoke / Gajoldoba" },
  { name: "Mirik", x: 480, y: 120, key: "Mirik" },
  { name: "Kurseong", x: 530, y: 135, key: "Kurseong" },
  { name: "Ghoom", x: 650, y: 68, key: "Ghoom" },
  { name: "Darjeeling", x: 760, y: 48, key: "Darjeeling" },
  { name: "Lamahatta", x: 865, y: 78, key: "Lamahatta" }
];
