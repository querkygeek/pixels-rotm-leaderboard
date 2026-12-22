import type { BuiraEntry, PersistedState } from "./types";

export function createInitialBuiras(): BuiraEntry[] {
  const h = (hoursAgo: number) =>
    new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();

  return [
    {
      id: "bui-sourav",
      name: "Sourav Debnath",
      wing: "Photography",
      batch: "2025",
      points: 260,
      note: "Always first on campus with two DSLRs and zero sleep during fests",
      createdAt: h(120),
      updatedAt: h(4),
    },
    {
      id: "bui-subham",
      name: "Subham Roy",
      wing: "Video & Editing",
      batch: "2025",
      points: 215,
      note: "Survived 48-hour aftermovie render marathons in the club room",
      createdAt: h(120),
      updatedAt: h(10),
    },
    {
      id: "bui-ritika",
      name: "Ritika Sen",
      wing: "Design",
      batch: "2026",
      points: 175,
      note: "Reviewed 40 poster drafts before midnight without missing a detail",
      createdAt: h(96),
      updatedAt: h(16),
    },
  ];
}

export function createInitialState(): PersistedState {
  const now = new Date().toISOString();
  const h = (hoursAgo: number) =>
    new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();

  return {
    initialized: true,
    config: {
      cycleTitle: "December 2026",
      subtitle:
        "Recognizing standout photography, visual design, editing, and field coverage across Pixels Club, NIT Agartala.",
      buiraSubtitle:
        "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month.",
      updatedAt: now,
    },
    rangers: [
      {
        id: "rng-anirban",
        name: "Anirban Debbarma",
        wing: "Photography",
        batch: "2027",
        points: 340,
        createdAt: h(168),
        updatedAt: h(2),
      },
      {
        id: "rng-shreya",
        name: "Shreya Chakraborty",
        wing: "Design",
        batch: "2027",
        points: 315,
        createdAt: h(168),
        updatedAt: h(5),
      },
      {
        id: "rng-rohit",
        name: "Rohit Tripura",
        wing: "Cinematography",
        batch: "2026",
        points: 285,
        createdAt: h(168),
        updatedAt: h(9),
      },
      {
        id: "rng-ishita",
        name: "Ishita Paul",
        wing: "Video & Editing",
        batch: "2028",
        points: 240,
        createdAt: h(140),
        updatedAt: h(14),
      },
      {
        id: "rng-koustav",
        name: "Koustav Bhattacharjee",
        wing: "Tech & Web",
        batch: "2027",
        points: 210,
        createdAt: h(120),
        updatedAt: h(19),
      },
      {
        id: "rng-meghna",
        name: "Meghna Das",
        wing: "Content & PR",
        batch: "2028",
        points: 185,
        createdAt: h(96),
        updatedAt: h(28),
      },
    ],
    buiras: createInitialBuiras(),
    logs: [
      {
        id: "log-1",
        rangerId: "rng-anirban",
        rangerName: "Anirban Debbarma",
        delta: 50,
        reason: "Winter Campus Golden Hour Photo Walk Lead",
        createdAt: h(2),
      },
      {
        id: "log-2",
        rangerId: "rng-shreya",
        rangerName: "Shreya Chakraborty",
        delta: 45,
        reason: "Pixels Exhibition Poster & Identity System",
        createdAt: h(5),
      },
      {
        id: "log-3",
        rangerId: "rng-rohit",
        rangerName: "Rohit Tripura",
        delta: 40,
        reason: "Aftermovie Color Grade & Gimbal Coverage",
        createdAt: h(9),
      },
      {
        id: "log-4",
        rangerId: "rng-ishita",
        rangerName: "Ishita Paul",
        delta: 35,
        reason: "Workshop Recap Reel Edit",
        createdAt: h(14),
      },
      {
        id: "log-5",
        rangerId: "rng-koustav",
        rangerName: "Koustav Bhattacharjee",
        delta: 30,
        reason: "Club Gallery Showcase Deployment",
        createdAt: h(19),
      },
      {
        id: "log-6",
        rangerId: "rng-meghna",
        rangerName: "Meghna Das",
        delta: 25,
        reason: "Orientation Outreach & Editorial Captioning",
        createdAt: h(28),
      },
    ],
  };
}
