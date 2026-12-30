import { character } from "../company/cast";
import { colorLabel, favorLine, maskName } from "../labels";
import type { CharacterId } from "../types";
import type { Goal } from "./chronicle";
import { CROSSING, NOKAMA_JOINED, REQUEST } from "./ferry";
import { MEMORY_TEXT, type MemoryKey } from "./memories";
import { ACCOUNT, FIRST_FRIEND, FIRST_LEVEL, SOUND, allyFor } from "./milestones";
import { ARRIVALS, FULL_POWER } from "./text";

// Word for word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story-chronicle.md.

type Friend = Exclude<CharacterId, "you">;

/** Each mask's own story, by the level it's told at. */
const MASKS: Record<string, Record<number | "colors", string>> = {
  // Hau
  "1": {
    2: `Someone throws a snowball. It stops a hand's width from your face and thinks better of it.`,
    3: `You hold the shield over three strangers in a rockfall. When the dust clears, they aren't strangers.`,
    5: `The guard at the gate asks what it's like to have a shield. You don't know what to tell him. He has always stepped in front of you without one.`,
    colors: `Six shields, one for each village. For one night, nobody has to keep watch.`,
  },
  // Kaukau
  "2": {
    2: `You hold your breath out of habit. A fish waits politely for you to finish.`,
    3: `There's a road on the sea floor. Someone has swept it recently.`,
    5: `You fall asleep at the bottom of the bay and wake up rested. Something very large has curled up around you.`,
    colors: `You hold all six up to the sun, and the floor turns into every sea there ever was.`,
  },
  // Miru
  "3": {
    2: `You step off a wall and land a little later than you should. You climb back up and do it again.`,
    3: `You float up to put an egg back in its nest. The mother looks at you, then down, for the ladder.`,
    5: `You float higher than you ever have. From up here, the island looks a little like a face. It looks tired.`,
    colors: `You tie the sixth one down next to the other five.`,
  },
  // Kakama
  "4": {
    2: `You run to the next village and back. The door you left through is still swinging.`,
    3: `You deliver a letter before it's finished. The writer would like it back.`,
    5: `You can run on the sea, as long as you don't think about it. By the time you do, you're across.`,
    colors: `You line up all six and look away. When you look back, brown has won.`,
  },
  // Akaku
  "5": {
    2: `You look through a wall. Someone on the other side is looking at the wall.`,
    3: `You win every guessing game in the village. You're no longer invited to guessing games.`,
    5: `You look through your old mask. Someone has scratched a name inside, too faint to read. You know the handwriting.`,
    colors: `All six face the same corner of the room. There's nothing there. They won't look away.`,
  },
  // Pakari
  "6": {
    2: `You shake hands with the blacksmith. You both apologize.`,
    3: `You pull a cart out of the mud. The mud comes too.`,
    5: `You hold up the tunnel until everyone's out. Then a bit longer, because someone went back for the crab.`,
    colors: `Six on one shelf. You've mended the shelf twice.`,
  },
  // Huna
  "7": {
    5: `A Rahi looks straight at you and yawns. You don't breathe again until sunset.`,
    6: `Everything hides but your shadow. A small bird sits down in it, out of the sun.`,
    7: `You spend a day unseen in the market. One trader lowers his voice when he talks about his best koli balls. You decide not to buy one.`,
    8: `You win at hide-and-seek. By evening you have to go and find the others.`,
    10: `You stand unseen at the edge of the fire while they tell the old stories. Someone has left a space for you.`,
    colors: `Six of them hang on your wall. On quiet nights you count five.`,
  },
  // Rau
  "8": {
    5: `The carving over the door isn't a prayer. It says "Mind your head."`,
    6: `You can follow what the birds are saying now. It's mostly about which riders are heavy.`,
    7: `Two Rahi are growling at each other on the path. You listen, then go around. It's a family matter.`,
    8: `Three words are carved over the temple door. You can read "unity". You can read "duty". The third is worn smooth, from everyone who ever touched it.`,
    10: `You try it on the crab. It says one word, over and over. You think it might be your name.`,
    colors: `Six colors, and each translates one old word differently. You like the one that says "home".`,
  },
  // Mahiki
  "9": {
    5: `You make a second you. It waves first.`,
    6: `You're a very good rock. A carver walks around you twice, holding a chisel.`,
    7: `You turn into a Rahi as a joke. Nobody laughs until they're out of the tree.`,
    8: `You try looking like a Toa. It's a little big on you. You keep it on until supper.`,
    10: `You could look like anyone now. A friend walks up to your best disguise and asks if you've eaten.`,
    colors: `You lay out all six. There are seven.`,
  },
  // Komau
  "10": {
    5: `You tell a wild Rahi to sit. It sits. You hadn't planned any further than that.`,
    6: `You and your bird agree on where to land. It was the bird's idea. You're fairly sure.`,
    7: `Two koli players stop arguing over a goal and shake hands. Then they look at their hands.`,
    8: `You could make anyone say yes now. You've started asking twice.`,
    10: `A Rahi charges at you in a rusted mask. You don't tell it to stop. You lift the mask off, and sit with it until it remembers.`,
    colors: `The six of them stand in a very neat row. You don't remember deciding to do that.`,
  },
  // Ruru
  "11": {
    5: `It turns out the dark has stairs. You'd been using the other way down.`,
    6: `You find every koli ball anyone has ever lost. By evening there's a queue at your door.`,
    7: `Something in the cave has been watching you for weeks. You wave. It waves back.`,
    8: `In the deepest place, the dark looks back at you. You wait. It blinks first.`,
    10: `You don't need a light anymore. You carry one anyway, for whoever is behind you.`,
    colors: `Six pairs of empty eyes in a dark room. You say goodnight to them now. It seemed rude not to.`,
  },
  // Matatu
  "12": {
    5: `You lift a pebble without touching it. You tell everyone. They ask to see the pebble.`,
    6: `You call your lunch across the table. It arrives faster than you'd planned.`,
    7: `You save a goal from the far end of the koli field. Nobody knows it was you. You feel terrible. You do it again.`,
    8: `A boat slips its rope in the night. You hold it from the shore until morning, and never mention it.`,
    10: `You could move a mountain now. You still have the pebble.`,
    colors: `You reach over to straighten the sixth one. It has already straightened itself.`,
  },
};

const DISCOVERIES: Record<string, string> = {
  "all-commons": `Six Noble Masks, six kinds of wisdom. Mostly you notice how heavy the bag is.`,
  "all-rares": `Six Great Masks on one blanket. The wind drops. Far below the island, something turns over in its sleep.`,
};

/** Nokama's request, and the morning after it. */
const FERRY: Record<string, { title: string; text: string }> = {
  [REQUEST]: {
    title: "The ferry",
    text: `You've drawn the little ferry six times, once for each trip across the bay. Nokama turns the page sideways to get a better look at the passengers.

"I'll be away tomorrow," she says. "Will you draw the first crossing for me?"

"I might be somewhere else tomorrow."`,
  },
  [CROSSING]: {
    title: "The first ferry",
    text: `In the morning, the little ferry is still tied up at the landing.

By the time the first passenger arrives, you've drawn the ferryman asleep, his breakfast going cold, and the bird that's been helping itself.`,
  },
};

const FIRST_CRAB_LINE =
  `A crab bursts out of the mist, skids to a stop and drops a pack on your foot. It's beside itself. You've never met. Have you?`;
const CRAB_LINES = [
  `The crab is back. It walks around you twice, to be sure it's you.`,
  `The crab turns up with a racing number on its shell and your pack on its back. It was winning, until it saw you.`,
  `The crab has brought a pack, a shell and half a fish. You get the pack. You also get the fish.`,
  `You find the crab on the beach where you first woke up, with your pack. It still goes back there to check.`,
  `Something knocks, very low down on the door. It's the crab.`,
  `The crab has wrapped this one in seaweed. It's proud of the knot.`,
  `The crab puts down your pack and lowers its shell, as if you're supposed to climb on.`,
  `The crab searched the whole beach for you. You were inland. It doesn't bring it up.`,
  `The crab won't let go of the pack until you've scratched its shell. A little to the left.`,
  `The crab is showing your pack to another crab. They both turn to look at you.`,
  `It rained all night. The pack is dry. The crab is not.`,
];

/** On the crab's card. */
export const CRAB = {
  better: "One mask inside is Rare or Mythic.",
  region: (key: string) => {
    const { toa, turaga } = allyFor(key)!;
    return `One ${colorLabel(turaga.color!).toLowerCase()} Common and one ${colorLabel(toa.color!).toLowerCase()} Rare.`;
  },
  open: "Open its pack",
  more: (count: number) => `${count} more after this one`,
};

/** Around the entries. */
export const PAGE = {
  title: "Chronicle",
  intro: "Nobody asked you to write this down.",
  asked: "You were going to write it down anyway.",
  chronicler: "Kept by the Chronicler. That's you now.",
  empty: "Nothing yet. The pages are still a little damp.",
  next: "Not written yet",
  pack: "The crab is saving a pack for this one.",
  better: "The crab is saving a better pack for this one.",
  before: "In the time before time",
  beforeNote: "You remember most of it.",
};

/** Your title, on your own card. */
export const CHRONICLER = "Chronicler";

/** Under the first ferry. */
export const APPOINTED = "You're the Chronicler now.";

/** The name of an entry, for one that's written and one that isn't yet. */
export function entryTitle(key: string): string {
  const { kind, id, level } = parts(key);
  switch (kind) {
    case "ally":
      return allyFor(key)!.region;
    case "joined":
      return `${character(id).name} joined you`;
    case "full":
      return `${character(id).name}'s full power`;
    case "level":
      return `${maskName(id)}, level ${level}`;
    case "colors":
      return `${maskName(id)} in every color`;
    case "ferry":
      return FERRY[key].title;
    case "memory":
      return MEMORY_TEXT[key as MemoryKey].title;
    default:
      return key === "all-commons" ? "All six Commons" : "All six Rares";
  }
}

/** Paragraphs have an empty line between them. */
export function entryText(key: string): string {
  const { kind, id, level } = parts(key);
  switch (kind) {
    case "ally":
      return allyFor(key)!.title;
    case "joined":
      return ARRIVALS[id];
    case "full":
      return FULL_POWER[id as keyof typeof FULL_POWER];
    case "level":
      return MASKS[id][level];
    case "colors":
      return MASKS[id].colors;
    case "ferry":
      return FERRY[key].text;
    case "memory":
      return MEMORY_TEXT[key as MemoryKey].text;
    default:
      return DISCOVERIES[key];
  }
}

/** How far you are. A level that's nearly there still says the one before it. */
export function goalLine({ key, progress: { have, need } }: Goal): string {
  const { kind, id } = parts(key);
  switch (kind) {
    case "full":
      return favorLine(id, have) ?? "";
    case "level":
      return `Level ${Math.floor(have)} now`;
    case "colors":
      return `${have} of ${need} colors`;
    default:
      return `${have} of ${need} found`;
  }
}

/** What the crab's pack is for. */
export function giftFor(key: string): string {
  if (key === SOUND) return "For turning on music and sound effects";
  if (key === ACCOUNT) return "For creating an account";
  if (key === FIRST_LEVEL) return "For leveling up your first mask";
  if (key === FIRST_FRIEND) return "For finding a friend";
  if (key === NOKAMA_JOINED) return "For meeting Nokama";
  if (key === REQUEST) return "For Nokama's request";
  if (key === CROSSING) return "For drawing the ferry for Nokama";
  const pair = allyFor(key);
  if (pair) return pair.title;
  const { kind, id, level } = parts(key);
  switch (kind) {
    case "level":
      return `For your ${maskName(id)} at level ${level}`;
    case "colors":
      return `For your ${entryTitle(key)}`;
    default:
      return `For ${entryTitle(key).replace("All", "all")}`;
  }
}

/** Over a region's pack while it's still closed. Null for any other pack. */
export function giftFrom(key: string): string | null {
  const pair = allyFor(key);
  return pair ? `Open a gift from Toa ${pair.toa.name}` : null;
}

/** The first line is for the very first pack. The others come in turn. */
export function crabLine(opened: number): string {
  return opened === 0 ? FIRST_CRAB_LINE : CRAB_LINES[(opened - 1) % CRAB_LINES.length];
}

function parts(key: string) {
  const [kind, id, level] = key.split(":");
  return { kind, id: id as Friend, level: Number(level) };
}
