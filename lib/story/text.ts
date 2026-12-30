import { character } from "../company/cast";
import type { CharacterId, CompanionId } from "../types";

// Word for word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story.md,
// and the companions' arrivals from story-memories.md next to it.

type Friend = Exclude<CharacterId, "you">;

export const ARRIVALS: Record<Friend, string> = {
  tahu: `Smoke on the ridge. A figure in red kneels in the ash, turning a mask over in his hands. "I know this," he says. "I don't know why."`,
  gali: `The tide goes out and doesn't come back. A figure in blue stands where the waves were, holding them still with one hand. "Sorry," she says, and lets go. "I was trying to remember something."`,
  lewa: `Someone laughs above you. A figure in green hangs upside down from a vine, perfectly at ease. "Long sky-fall, quick-stop," he says. "Best part of my day."`,
  pohatu: `A boulder rolls past, then another. A figure in brown jogs after them, waving. "Whoa, sorry! No dents?" he says. "Good." He falls in beside you. "So, where are we going?"`,
  kopaka: `There are footprints in the snow, and they circle you twice. A figure in white steps out from behind the ice. "You're no threat," he decides. It seems to disappoint him.`,
  onua: `The ground hums. A hand pushes up through the soil, then a figure in black, blinking at the light. "Forgive me," he says softly. "It's quieter down there."`,
  vakama: `An elder feeds a fire that gives no smoke. The guard at the gate greets you like an old friend, then stops, confused. "Let them in," says the elder. "The stones said someone would come."`,
  nokama: `The village floats, and so do its lights. An elder is reading a wet stone wall with her fingertips, and makes room for you beside her. "You notice things," she says. "Write them down."`,
  matau: `You climb until you can't see the ground. An elder swings down beside you, far too fast for his age. "A slow-walker!" he says, delighted. "We can fix that."`,
  onewa: `Chisels stop as you walk in. An elder turns a lump of rock in his hands, unimpressed with it, then with you. "There's something in there," he says. You're not sure which of you he means.`,
  nuju: `An elder watches the sky through a crack in the ice. He whistles twice and clicks his tongue. You don't know the language. You're almost certain he said you're late.`,
  whenua: `Lamps burn low in the tunnels. An elder walks the shelves, touching each old thing as if it might wake. "Everything is remembered somewhere," he says, and looks at your mask a little too long.`,
  jaller: `The guard from the gate has spread a map of the island across your path. He's short of guards for most of it. "You could take this part," he says, pointing. "You always said you'd think about it." He frowns at the map. "I don't know why I said that."`,
  maku: `A canoe slides out of the bushes by the river, with someone already paddling. "If anyone asks, I'm practicing," she says. She hands you the other paddle, as if you'd only just put it down.`,
  onepu: `Something very fast goes past in the tunnel, and then comes back. The rider tells you his name, and then his titles. It takes a while. "I'll give you a head start," he says. You hadn't said anything about racing.`,
};

export const FULL_POWER: Record<Exclude<Friend, CompanionId>, string> = {
  tahu: `You ride a board across the lava as if you've done it a hundred times. Tahu stares. "Who taught you that?"`,
  gali: `"The sea trusts you," says Gali. "So do I."`,
  lewa: `"Enough ground-walking," says Lewa. "Tight-hold!" You don't ask to what.`,
  pohatu: `Pohatu kicks a boulder to you. You kick it back. He talks about it for days.`,
  kopaka: `Kopaka walks beside you now, not ahead. He doesn't mention it.`,
  onua: `Onua shows you a tunnel he's shown nobody. He dug it wide enough for two.`,
  vakama: `"I've seen how this ends," says Vakama. "I'd still walk it with you."`,
  nokama: `Nokama reads the wall aloud. The last line is new. It's about you.`,
  matau: `Matau races you to the top of the tree and lets you win. He'll never admit it.`,
  onewa: `Onewa hands you the rock. It's carved now. It looks like you.`,
  nuju: `Nuju whistles, and this time you understand all of it.`,
  whenua: `Whenua clears a space on the shelf and sets down a label. It's blank, for now.`,
};

/** For players whose friends were found before anyone could arrive. */
export const GATHERING =
  `The mist thins, and you see you were never alone. The ones your masks called back have been here all along, waiting for you to look up.`;

/** The way from the beach to the first friend. */
export const PATH = "You follow a path you don't remember knowing.";

export function joinedLine(characters: CharacterId[]): string {
  return characters.length === 1
    ? `${character(characters[0]).name} has joined you.`
    : `${characters.length} friends have joined you.`;
}

export function fullPowerLine(id: CharacterId): string {
  return `${character(id).name} now gives full power`;
}
