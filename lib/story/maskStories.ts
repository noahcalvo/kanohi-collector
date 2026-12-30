import type { CharacterId } from "../types";

// Word for word from docs/superpowers/specs/2026-12-29-mask-stories-design.md.

type Friend = Exclude<CharacterId, "you">;

interface MaskStory {
  title: string;
  /** Everyone the story names. */
  names: Friend[];
  text: string;
  /** Told until all of them have joined, so that it names nobody early. */
  before: string;
}

/** Each mask's own story, from its first copy on. */
export const MASK_STORIES: Record<string, MaskStory> = {
  // Hau
  "1": {
    title: "The Place of Far-Seeing",
    names: ["kopaka", "pohatu"],
    text: `The villagers call this the Place of Far-Seeing. It's the top of the mountain, and it takes most of a day to get to. Snow is falling. With the Hau on, it settles in a ring around you, a hand's width away.

Kopaka found one up here, gray and half buried, with nobody guarding it. Pohatu had come along without being asked.

"He'll tell you he was keeping watch," says Pohatu. "He was looking at the view."`,
    before: `The villagers call this the Place of Far-Seeing. It's the top of the mountain, and it takes most of a day to get to. Snow is falling. With the Hau on, it settles in a ring around you, a hand's width away.

One was found up here, gray and half buried, with nobody guarding it. There are two sets of footprints in the story. Everyone who tells it agrees that one of them wasn't invited.`,
  },
  // Kaukau
  "2": {
    title: "Halfway down",
    names: ["lewa"],
    text: `It's a mask for breathing underwater, and it hung halfway down a cliff, a long way from any water. Something with too many legs lived at the bottom, and rattled its tail at anyone who looked over the edge.

Lewa didn't look. He jumped, caught the mask on the way past, and remembered about floating somewhere after that.

"Quick-grab, slow-fall," he says. You ask what he'd have done if the mask had been stuck. He has clearly never thought about it.`,
    before: `It's a mask for breathing underwater, and it hung halfway down a cliff, a long way from any water. Something with too many legs lived at the bottom, and rattled its tail at anyone who looked over the edge.

Someone jumped for it. There's no rope in the story, and no ladder. You've asked.

You look over the edge through the Kaukau. The ground far below wavers, as if the sea had been there once and might come back.`,
  },
  // Miru
  "3": {
    title: "The bottom of the sea",
    names: ["gali"],
    text: `Three of them walked into the sea and didn't come up for a long time. That's how Gali tells it, as if she hadn't been one of them.

At the bottom was something huge with long arms, in a rusted mask that kept it angry. They got the mask off. After that, it was as quiet as the water.

The Miru was lying in the sand. A mask for floating, all the way down there. "I think it was tired," says Gali. You aren't sure if she means the mask.`,
    before: `Three of them walked into the sea and didn't come up for a long time. That's how they tell it in the village on the water.

At the bottom was something huge with long arms, in a rusted mask that kept it angry. They got the mask off. After that, it was as quiet as the water.

The Miru was lying in the sand. A mask for floating, all the way down there. You let go of yours above the bed, to see. It lands on the blanket, like anything else.`,
  },
  // Kakama
  "4": {
    title: "The clearing",
    names: ["tahu", "gali"],
    text: `There's a clearing in the rainforest with a black stump in the middle. The fastest mask on the island sat at the top of that tree for longer than anyone remembers, stuck in a knot in the wood.

Climbing would have taken a while. Tahu burned the tree down. Then the one next to it caught, and a few more after that, until Gali put it all out with rain and left without a word.

"It was quicker," says Tahu. He comes here more often than you'd expect. All around the stump, somebody has been planting.`,
    before: `There's a clearing in the rainforest with a black stump in the middle. The fastest mask on the island sat at the top of that tree for longer than anyone remembers, stuck in a knot in the wood.

Climbing would have taken a while. Someone burned the tree down. It rained hard that day, the villagers say, out of a clear sky.

All around the stump, somebody has been planting.`,
  },
  // Akaku
  "5": {
    title: "The river in the rock",
    names: ["tahu"],
    text: `The guard at the gate knew an old story. The Akaku was in the deepest cave there is, past a chasm and over a narrow stone bridge. Tahu went in with his sword on fire, so that he could see.

There were small red lights down there. They liked the fire. They came to it by the hundred, on a great many legs.

He put the mask on with his back to the wall, and the wall went away. There was silver in the rock, he says, and a river deep inside it that nobody has ever heard. He always goes quiet when he gets to the river.`,
    before: `The guard at the gate knows an old story. The Akaku was in the deepest cave there is, past a chasm and over a narrow stone bridge. Someone went in with a fire, to see by.

There were small red lights down there. They liked the fire. They came to it by the hundred, on a great many legs.

Whoever it was put the mask on with their back to the wall, and the wall went away. There was silver in the rock, and a river deep inside it that nobody has ever heard. The guard goes to that wall sometimes and puts his ear against it.`,
  },
  // Pakari
  "6": {
    title: "The boat",
    names: ["kopaka", "lewa"],
    text: `In the middle of the lava there's an island, just big enough to stand on. The Pakari was on it. A mask for strength isn't much help until you've reached it.

Kopaka tried to freeze the lava. Then he tried a bridge. In the end he made a boat out of ice and rowed across, and it got smaller all the way.

You ask how he got back. "Lewa," says Kopaka. He watches the lava for a while. "Don't ask Lewa."`,
    before: `In the middle of the lava there's an island, just big enough to stand on. The Pakari was on it. A mask for strength isn't much help until you've reached it.

Someone tried to freeze the lava. Then they tried a bridge. In the end they made a boat out of ice and rowed across, and it got smaller all the way.

Nobody can tell you how they got back. With the Pakari on, maybe they jumped. You look at how far it is. You decide to believe that somebody caught them.`,
  },
  // Huna
  "7": {
    title: "The empty seat",
    names: ["vakama"],
    text: `Vakama is telling a story by the fire when the Huna makes him disappear. It can't hide his shadow, and the fire throws that up on the wall.

The shadow puts two hands to its head and grows horns. It's a beast too big for anyone to fight. An old man stood against a wall and let it see him. It charged, and then he wasn't there.

The front row asks if the old man was him.

"It was a very good wall," says the empty seat. The shadow's horns are still stuck in it.`,
    before: `There's a story they tell by the fire, about a beast too big for anyone to fight. An old man stood against a wall and let it see him. It charged. Then he used the Huna, and there was only the wall.

You try yours. Your hands disappear, and then your knees. Your shadow stays, on the wall behind you with everyone else's.

Two of the shadows have empty seats in front of them. One of the seats is yours.`,
  },
  // Rau
  "8": {
    title: "Low tide",
    names: ["nokama"],
    text: `Nokama takes you to a sea cave that you can only reach at low tide. Six tall figures are carved into the back wall, with row after row of old letters under them. You put on the Rau, and the letters turn into words.

It's a list of fish. Every catch, every day, for years and years. "Somebody thought it was worth the stone," says Nokama.

You ask who carved the figures. "Not me," she says. You hadn't thought it was.`,
    before: `There's a sea cave that you can only reach at low tide. Six tall figures are carved into the back wall, with row after row of old letters under them. You put on the Rau, and the letters turn into words.

It's a list of fish. Every catch, every day, for years and years. Somebody thought it was worth the stone.

The last row is newer than the others. It says that if you've read this far, the tide is coming in.`,
  },
  // Mahiki
  "9": {
    title: "Which one",
    names: ["matau"],
    text: `"The Mahiki is for very-serious-business," says Matau. Then there are two of him.

They walk down the branch side by side, telling you about the day a Toa nearly flew off a cliff and a wise old Turaga pulled him back. They can't agree on the word. One of them says quick-wise. The other says handsome-wise.

You watch the leaves, to see whose feet are bending them. Neither. Somebody laughs, much higher up.`,
    before: `In the village in the trees, they say the Mahiki is for serious business. Then they tell you about the day the same elder stood on every bridge at once, giving different directions.

Only one of him was real, so they took a vote. They got it wrong. He still brings it up.`,
  },
  // Komau
  "10": {
    title: "The carver's thumb",
    names: ["onewa"],
    text: `One of the carvers holds his chisel wrong. Onewa has told him so every morning for a year.

You ask why he doesn't use the Komau. He could make anyone do anything. It would be over in a moment.

"Then I'd have one good carving," says Onewa, "and no carver." He walks over, grumbling, and moves the carver's thumb.`,
    before: `The carvers say their elder has a mask that could make anyone do anything. You ask what he does with it.

They think about that. Mostly, they say, he shouts.

One of them shows you where to put your thumb when you hold a chisel. It took him a year to get it right. Nobody made him.`,
  },
  // Ruru
  "11": {
    title: "Letters near the roof",
    names: ["whenua"],
    text: `Whenua takes you down a tunnel that hasn't been used in years. There's no light, but he has the Ruru, so he tells you what's there as you walk. A shelf of crystals. A pool. A wall that's moving, so this way, please, and not too fast.

Further on he stops, and lifts your hand up toward the roof. Someone has cut letters into the stone, very small.

"Mine," he says. "I wanted somebody to know I'd been here." He has to stretch to touch them. "I'd forgotten I was ever that tall."`,
    before: `There's a tunnel that hasn't been used in years. With the Ruru on, you can see why. One of the walls is moving. You go around.

Further on, someone has cut letters into the stone, very small, and so close to the roof that you have to climb on a rock to see them.

They would have been here alone, a long time ago, in the dark. You put your hand over the letters for a moment, so they know that somebody came.`,
  },
  // Matatu
  "12": {
    title: "The blanket",
    names: ["nuju"],
    text: `Nuju is watching the sky, and it's so cold in here that the lamp has ice on it. Behind him, a blanket gets up off the shelf, crosses the room and lands on your shoulders.

He whistles twice, with a click at the end. Matoro, who translates for him, takes a while over it.

"He says you're letting the cold in," says Matoro. He listens again. "There was more. He says I don't have to tell you the rest."`,
    before: `In the village in the ice, things put themselves away. A cup. A door that someone left open. Nobody looks up when it happens.

You leave your blanket at the gate, on purpose. When you find your bed, it's there, folded. You say thank you to the room.

Somewhere far off, something whistles.`,
  },
  // Vahi
  "13": {
    title: "Behind the stone",
    names: ["vakama"],
    text: `For as long as anyone knew, the Vahi was behind a loose stone in the wall of the shrine. Vakama shows you the gap. There's no dust in it.

"It's for when everything else has been tried," he says. You ask if anyone ever has. A spark comes up out of the fire, and takes a very long time to land.

You ask who made it. "Someone young," says Vakama, "in a great hurry." He puts the stone back, though there's nothing behind it now.`,
    before: `In the shrine of the village by the fire, there's a loose stone in the wall. Behind it is a gap the size of a mask. There's no dust in it.

The guard says it has always been empty. Then he says that it hasn't. He looks at the stone for a while.

A spark comes up out of the fire, and takes a very long time to land. Neither of you mentions it.`,
  },
};

/** What the player may read about a mask, given whoever they've met. Null if it has no story. */
export function maskStory(
  maskId: string,
  met: readonly CharacterId[],
): { title: string; text: string } | null {
  const story = MASK_STORIES[maskId];
  if (!story) return null;
  const { title, names, text, before } = story;
  return { title, text: names.every((id) => met.includes(id)) ? text : before };
}
