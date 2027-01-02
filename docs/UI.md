# UX Design Doc

## Purpose

To converge on one design. The UI should feel like a premium digital collectible album, not a game HUD.

The interface should feel clean, sterile, airy and precise. The world it presents should feel warm, ancient and alive. The interface is the canvas: pages, cards, buttons and type. The world is what's on it: masks, characters, scenes and story, in the balance described under [the atmosphere](IDENTITY.md#the-atmosphere).

What the whole game should feel like, and how it talks, is in [IDENTITY.md](IDENTITY.md). This page is how that looks, moves and sounds.

## Core Design

- Design the UI with a clean, sterile, modern collectible-game aesthetic inspired by Pokémon TCG Pocket.
- Prioritize soft gradients, light backgrounds, and high visual breathing room.
- Use rounded cards, pill-shaped buttons, subtle shadows, and low-contrast dividers.
- The interface should feel calm, airy, and polished, never dense or noisy.
- Avoid harsh borders, heavy outlines, dark themes, or saturated UI chrome.
- Typography should be simple, friendly, and highly legible, with generous line height and clear hierarchy.
- Animations should be slow, smooth, and minimal, emphasizing delight over feedback.

## Layout and Spacing

- Use large margins and generous padding throughout.
- Favor fewer elements per screen over compact efficiency.
- Center important content in floating cards with soft drop shadows.
- Treat empty space as a first-class design element, not wasted space.
- On a phone the page reaches behind the status bar and the home indicator (`viewportFit` in `app/layout.tsx`), so a dialog covers everything. Whatever touches an edge of the screen keeps clear of them with `env(safe-area-inset-*)`: usually `max()` of that and its own margin. The inset can be 0 on any phone, and the page has to look right then too.

## Color and Surface

- Base the UI on light neutral surfaces (off-white, very pale blue, soft gray).
- Accents should use muted pastels or gentle gradients, never pure primaries.
- Use color sparingly to highlight actions or rarity, not for structural layout.
- Backgrounds should feel frosted, airy, and slightly luminous, not flat white.

## Component Styling

UI components should appear soft and touch-friendly:
- Rounded corners (medium–large radius)
- Subtle elevation via light shadow or glow
- No visible borders unless necessary
- Buttons should feel like “floating pills,” not boxes
- Interactive states should use opacity, scale, or glow, not sharp color changes.
- A press shows at once: what's under the finger gets a little smaller and paler with no transition, and only eases back. Buttons do this by themselves, and anything else that's pressed gets the class `press` (`app/globals.css`). With reduced motion it only gets paler. Hover looks are only for a mouse, as a finger leaves them behind.

## Motion and Interaction

- Animations should feel gentle and reassuring, never snappy or aggressive.
- Prefer fade, slide, and scale transitions with easing curves.
- Avoid fast bounces, elastic motion, or gamey particle effects in the base UI.
- Opening a pack is an exception, because it is the moment players collect for. The player tears the pack, a dark shape rises out of it, and it turns to face them as color fills it from the chin up. A tap skips the dark shape, but never the color. Then they hold the mask: it sways slowly and tilts under a finger. When its level goes up, a press fast forwards that, sounds and all (`FAST_FORWARD`), and never skips it: only the next press after it ends goes on. The page around it stays pale.
- Sometimes an Akaku sees into the pack first. The pack holds still under a white scope, which drifts until the player moves it. Inside it the pack turns to pale film, and the masks show as X-rays. A mask stays visible once the scope has rested on it, and "Look for me" finds both in a second. The scope shows shape and never hints at color. Under each mask it then says how many colors are left to find, or, while you explore a region, only whether the mask is missing in its color there. Once both are found the player keeps the pack, or swaps it: the old one slides off to the left as the new one comes in from the right.
- As the color nears the top, light comes on behind the mask in that color, more of it with rarity (`lib/revealEffects.ts`). It plays once, stays behind the mask and the words, and settles to a pale tint:
  - A new Common: a small burst of pixels, with no bloom.
  - A new Rare: a bloom across the page and a bigger burst.
  - Any Mythic: slow rays and the biggest burst.
  - A Rare duplicate: only a faint bloom, while protodermis fills its bar. A Common one gets no light.
  - A gray, black or white mask borrows the blue-green of protodermis, as its own color wouldn't show. The bloom only borrows it when the pull unlocks a new color. Gray does that only when it's found on a mask the player already had: then it gets the "New color" badge, its chime and the faint bloom. A new mask that's gray is just a new mask.
- A held mask's finish comes from its color: gray is brushed metal with a soft glint, any other color is glossy plastic with a clear band of light, and Vahi is molten gold that flows. Rarity adds sparkles on the edges: none for Common, now and then for Rare, more often for Mythic. Light only moves a pixel between its color's seven shades, so a lit mask is still pixel art.
- Portraits show each hero in their own color and original mask when found. Otherwise use the first wearable mask in Ta, Ga, Le, Po, Ko, Onu order. Equipment and saved sets show the actual loadout.
- Collection, Chronicle and shop masks prefer their original color, then the first unlocked tribal color, then plain gray. A Collection pick overrides the default for that visit. Color choices keep plain gray first when found, then follow the Friends village order, Toa before Turaga within each village.
- The big mask in the Collection (`<HeldMask>`) is held the same way: it sways slowly and tilts under a finger, which never scrolls the page. A newly picked mask carries on from the angle the last one had turned to. One band of light crosses it when it or its color is picked, and after that its shine moves as it turns. It has no sparkles, burst or rays, which belong to opening a pack. Every small mask on the page stays still.
- Equipping a mask is the other exception. It should feel like clicking a plastic part into place: the mask lifts off, presses onto the head, sticks for a beat, then snaps shut and stops dead, with no bounce. It snaps only once the change is saved. If it can't be saved, the mask lowers again.
- Someone joining is an exception too. Pale mist covers the page and parts, they step out of it, their eyes come on, then the story appears, then their name, with the sound of a new Rare. It's the one motion that takes seconds, so a press anywhere fast forwards it, and once Continue is there the next press goes on. It never gets dark, and it's never shown over an open pack.
- The first Kanohi has a moment of its own, once. When it's chosen, the page empties and the mask is there alone in 3D (`<KeptMask>`): light crosses it, then it fizzles away from the top, pixel by pixel, before "You follow a path". The Toa it brings steps out of the mist without a mask (`<FirstFriend>`). After the story it comes to them and snaps on as their name fades in. A press fast forwards all of it. Everyone who joins later already wears theirs.
- Every head has lit eyes: a pale center in a glow of the character's own color (`lib/company/cast.ts`), with a little of that light on the mask, so they show behind a mask of the same color too. Only the parts of the eyes that a mask's holes leave open are lit; Kaukau is see-through, so both show in full. When a mask is equipped they come on at the snap, with one flicker.
- In **Settings → Eye color**, you see the mask you wear and can change the light behind it. Leave a clear gap between the helper text and the top of the mask. The nine colors come from the [classic eye piece](https://www.bricklink.com/v2/catalog/catalogitem.page?P=32554). **Default** brings back your original warm light. The change is immediate and silent. The choice stays with your player, including as a guest. It applies to every picture of you, including memories and the portraits your friends see. A mask they haven't found stays a gray shape without eyes.
- A face in an open sheet answers a tap (`<FaceButton>`), and everyone does it in their own way: Kopaka gives one short, cold glance, Pohatu flashes twice with a bump, and you tilt your head and wink. It's the light of the eyes, and at most a small movement of the whole head with its mask on: no power, prop, or change of color or size. Who they are is in the timing (`app/lib/faceTap.ts`). It takes 0.4 to 1.8 seconds, ends exactly where it began, and never flashes more than three times in a second. A tap while it plays, or while a mask is being put on, does nothing, and putting one on stops it. Your reflection in the water stays still. Nothing says that a face can be tapped. It's silent, as it can be done over and over and nothing clicks. With reduced motion the eyes only grow brighter once, slowly, and the head stays still. The small heads on Home open the sheet, and don't do this.
- A region that calls you its ally has a short scene (`<AllyScene>`): its sign and its name, as at the end of the walk from the beach, then *Ally of the Ta-Matoran* in a burst of pixels in the two friends' colors. Kopaka, Nuju, Onua and Whenua lend the light of their eyes, as white, gray and black don't show on the page.
- Continue goes straight on to that region's pack: *Open a gift from Toa Tahu* comes first, then the pack below it, with its outermost pixels in the Toa's color. That border tears with the pack. If another scene waits, the pack ends on Continue instead of Close. The pack's own sounds are enough, so nothing new plays.
- Nokama's request and the first ferry have the whole page too (`<FerryScene>`). Far off in the mist the little ferry crosses the bay once, and in the morning it lies at the landing and a bird comes down on its roof (`<Bay>`). Both kinds of scene are a `<ScenePage>`: a press fast forwards, and once Continue is there the next one goes on.
- A memory has the whole page too (`<MemoryScene>`), also a `<ScenePage>`. You're there above the water in your old mask from the start (`<Reflection>`), whatever you wear now, then its words are typed (`<RememberedWords>`), and its title fades in under them, as in the Chronicle. It's calm: no mist, bay or burst.
- Naming day has the crab instead of you, and three pages of its own (`<NamingDay>`): what you remember, a field for a name, and what becomes of it. The crab stands at the same height on all three, so it never moves. The first and the last are typed. A thin line is drawn through the name once *You cross it out* is there.
- Finding the shrine has the whole page too (`<ShrineScene>`), and nothing on it but its words, which fade in. No picture, title or sound: it introduces a tool.
  - The joke needs time, so nothing gets past it by accident. Focus never starts in the field, a press within 600ms of the second or third page opening isn't meant for it (`useSettled`), a held Enter doesn't count, and neither do the Enter and Escape of a Japanese keyboard's own menu. Escape goes on with whatever is typed.
  - The name is shown and nothing else: it's never sent, saved or logged.
- The little shop has four parts (`<LittleShop>`), and the first is like any other memory, so what follows is a surprise. Then your masks come toward you and are set down on two pale shelves, one every 190ms: the Noble Masks below, then the Great Masks above. When the twelfth stands there a wave runs along the shelves, light crosses the wood and pixels burst out behind them. It's bigger than a new Rare and smaller than a Mythic, and happens once ever.
  - Then it asks which ones you'd never sell. The shelves stay exactly where they are, and the masks on them become buttons. A picked one rises a little with a heart. Nothing is picked for you, one is enough, and **Decide later** is always there. As on Naming day, a press within 600ms isn't meant for the page that just came.
  - The last part comes only once the choice is saved. If it can't be, the picks stay and the error is under the buttons. While nobody wears a Kaukau or a Ruru, it asks who should.
  - With reduced motion the shelf is simply full.
- In the Chronicle, a mask acts out its power next to its entries (`<MaskAct>`): Kaukau's square floods and an air bubble floats up, Huna fades until only its shadow is left. It plays once, when half of it is on screen, and again on a tap. It never loops, ends where it began, and moves only transforms and opacity.
- Your title comes with one small light: under the words of the first ferry a thin blue rule catches the light once, and *You're the Chronicler now.* fades in below it (`<JustAppointed>`). In the Chronicle both are simply there (`<Appointed>`).
- When the crab comes to Home with a pack, it scurries on the spot for a moment (`<CrabArrives>`), and three small pixel exclamation marks come up over its head and fade away. It plays once for each pack, when half of the crab is on screen and nothing covers the page. Going to another page and back doesn't replay it. It's silent, as the player didn't do anything. With reduced motion the crab stays still, and the marks only fade in and out.
- With reduced motion the pack fades out and the mask fades in, facing the player. There is no sway, sparkle, burst or rays, only the tint, but tilting still works. The scope waits instead of drifting, "Look for me" finds both masks at once, and a swapped pack fades. Equipping only fades the head and eyes in. The big mask in the Collection stays still until it's tilted, and no light crosses it. A scene fades in whole, with no mist, and the crab's name is already crossed out. The first Kanohi fades away in one piece, and fades in on its Toa. A mask in the Chronicle is stopped at the moment that says it best, and small pictures are simply there.
- The UI should feel like it’s inviting interaction, not demanding attention.

### Companions

- The heads in a region's box stand in one row (`<VillageRow>`). The Toa and Turaga fill it, and a companion comes after them at the same size, so the row scrolls sideways to show them. Their name is in the line below from the start. Every box is the same height, whoever is there.
- A soft arrow beside the heads says there's more. It blinks three times, slowly, once the box is on screen, and then holds still. It never blinks again once the row has been scrolled, and it's gone at the end. With reduced motion it doesn't blink. Never let it blink for good: that asks for attention.
- A swipe or a trackpad scrolls the row, and it always comes to rest on two whole heads. A mouse can drag it (`useMouseScroll`) or press the arrow, and gets a still one on the left to go back. Tab goes from head to head and the row follows. A drag never opens a card.
- A head fades as it goes in or out of the row, so none is seen cut in half. The row has room inside it for the shadows and the tip of a Huna, which reaches below a head. All of it is silent.
- Nothing shows before they're met: no shape in the mist, no gap, no arrow, nothing to scroll, and nothing in the loading placeholder. That goes for one who has joined but whose arrival hasn't been shown, too.
- Their card has their name, title, mask and power. There's no level and nothing to choose. After a pack, the card of their color has no **Equip mask** button.

### Your reflection

On Home you stand above still water that gives your mask back faintly (`<Reflection>`). Only you get this.

- The pack stays the biggest thing on Home. The head is 8rem wide, the picture around it 14.8 by 11.68rem, and the loading placeholder is the same size (`YOU_HEAD`). On your own sheet the head is 9rem.
- The face is sharp and has the page's only pair of your eyes. Under it is only the mask, blurred and broken into thin lines. The glow behind you brightens and dims very slowly, over 8 seconds each way, and holds still with reduced motion. The reflection stays still while a mask snaps on.
- The portrait is the **Change mask** button. Its accessible name includes the mask and power. Pressing it opens your sheet.
- It lights up with a pointer on the head or its bubble: a white ring around the bubble, a brighter inside, and everything a touch lighter. Nothing grows or moves. The title, the water and the glow around the bubble don't set it off, and neither does a finger. On your own sheet it doesn't light up either: that your face [answers a tap](#motion-and-interaction) there is for you to find.
- Your title is in gray below the portrait once you've earned it, never as a rank.

The button opens your sheet, where you try masks on the same face:

- **Picked and worn are different.** The blue outline is what you're looking at, the check is what you wear. Nothing is saved until **Wear mask**, and **Cancel** or closing the sheet forgets what you picked.
- Your old mask is always the first in the row, even with nothing else in it. **Put your old mask back on** shows only once it's picked.
- The row of masks stays where it is while the words above and the buttons below it change.
- Only what you can wear is in the row and among the colors: a mask is left out while friends wear every color you've found of it. Gray is there once it's been found.
- Browsing is silent. Wearing one gets the usual snap, once, and then the sheet closes by itself. If it's saved but the page couldn't be refreshed, the sheet says so and stays.
- At the bottom is a note to read, named after its story, and it changes with the mask you pick. Every mask has a story of its own (`lib/story/maskStories.ts`). Your old mask has a memory: the beach, or the first ferry once that has been told. It opens with your reflection in the picked mask. Reading is silent and changes nothing, and what you were trying on is still there after **Back**.

### The prologue

The first slides of the tutorial are the one place that's dark: white text on pure black, with nothing around it. No card, dots, heading, music or picture but Makuta's eyes, only the typewriter that types it (see [Sound](#sound)) and two small arrows next to each other (the `night` button). It's the legend, from before there was a you.

- Before "In the time before time..." there's nothing but the dark for a second and a half. Then it stands alone, and the rest of that slide waits for a press.
- Makuta's eyes blink open in the dark above the text as "But his brother, Makuta, grew jealous" is typed (`<MakutaEyes>`): a glimpse, dark again, then all of them. After that they blink slowly every five seconds, until the slide goes. A blink is only their light going out and coming back: there are no lids, and nothing moves or changes shape. They keep their own pace: a press that fast forwards the words doesn't hurry them. They're red with a pale middle, in pixels like the masks. They're silent, as the typewriter goes on under them. For whoever comes back to the slide they're already open, and blinking. With reduced motion they're open and still.
- The black ends at the beach. The pale page comes up out of it, and the surf comes in with "Salt."

Nothing else may be dark because of this.

### Words first

In the tutorial the words come first, and anything that could draw the eye from them waits.

- The text is typed (`useTyping`, `<TypedText>`), a little faster than people read, with a pause at a comma, a longer one at the end of a sentence, and the longest between paragraphs. On the slides it starts in the middle of the screen, and every new line lifts the ones before it, so the text is always centered as a whole (`<TypedSlide>`).
- The arrows come a second after the last letter, the masks to choose from after the line above them, and a friend's name and Continue after their story. The first friend's name comes with their mask, and Continue after the snap.
- A press while the words come fast forwards them, 2.5 times as fast (`FAST_FORWARD`), and never skips any. That goes for a tap, a click, the forward arrow and the keys alike, and for the pauses before and after the words too. The next words come at the usual pace again. What has been read once isn't typed again on the way back.
- Between the beach and the first friend lies a walk (`<WalkIn>`): the line, nothing but mist for a while, then the name of the region you've come to. Only then does anyone step out.
- A screen reader gets a slide's words at once. With reduced motion nothing is typed, and what waits for the words still leaves a moment for them.

Outside the tutorial only memories are typed: what you remember comes back a few words at a time. They have the same pace, press and voice, and their title and Continue wait for the last letter. The page where you name the crab isn't typed, as the player has the pen there. Everything else fades in, and in the Chronicle every text is simply there.

## Sound

Sound makes the big moments physical. On an iPhone, which can't vibrate from a web page, it's the only thing that lets a player feel a mask snap on.

**For every new feature, ask whether it needs a sound.** Most don't. It does if the player will remember the moment, or if something physical happens: a part clicks, a pack tears, someone arrives. Say what you decided in the design, even if it's "silent".

Stay silent for navigation, ordinary buttons, opening and closing, errors, scrolling, tilting, and anything that repeats by itself, such as a countdown (only [typed words](#sound) may). A sound on everything makes the big ones small.

- **Never before the picture.** A sound must not give away what the player can't see yet. Until a mask lands, every mask sounds the same.
- **Never for something that isn't saved.** A mask that couldn't be saved makes no click.
- **With the movement, to the frame.** The sound goes with what the player sees, and ends with it if they skip it. A landing rings on.
- **Bigger for rarer.** Duplicate, new Common, new Rare, Mythic. A new sound has to know its place in that order, and nothing is bigger than a Mythic.
- **In key.** Notes come from D Dorian (D E F G A B C), as the island music does, so any two can play at once.
- **Smooth for what a finger does, short for what clicks.** A tear is one long sound that follows the finger, not a row of small ones. A mask that snaps on is quick, but round: no sharp edge, and little above 3 kHz.
- **Only when it's an answer.** Almost every sound follows something the player did. The pack chime and typed words are the exceptions, and the softest of them all.
- **With reduced motion, sounds stay**, at the moments the calmer pictures have. Leave out the ones whose picture is gone.
- **Sound is never the only sign.** Everything it says is also on the screen, as many play with it off.

**The tutorial** has nothing but its typewriter until the player wakes up on the beach. Then the ocean comes in, with the instruments joining bit by bit, and the island goes on from there. For whoever turned music off it's one wave (`wave`) that leaves it quiet again. `useTutorialAudio` does both. From the beach on, one button in the corner mutes everything (`<MuteButton>`). The prologue goes without it on purpose, as nothing is around its words. The first Kanohi lands with the sound of a new Rare, as it shows alone, and that rings out while it fizzles away: the fizzling has no sound of its own. It clicks onto its Toa like any mask that's equipped. The ferry has one wave (`wave`), and so does The first morning, as it opens on a beach: it breaks before the words begin. Naming day has two small wooden notes as "Pewku" is written (`named`), softer than a new Common. In The little shop each mask lands on the shelf with a wooden note (`shelved`), one step higher and further right than the last, and the full shelf rings with a drum, low bowls and four bright notes (`fullShelf`): bigger than a new Rare, smaller than a Mythic. With reduced motion only `fullShelf` plays. A favorite that's kept has the two notes of `named`, and taking one off is silent. Adding a friend has them too, once it's saved. Sending a pack is silent, as the crab's line answers it, and so are removing a friend and changing a name or code. The other memories have only the voice of their typed words. Your title and the lessons are silent. A region's title has two bowls that answer each other and then ring together (`ally`), about as big as a new Rare.

**Typed words** have one of two voices (`useTyping`'s `voice`, `app/lib/sound/typingSounds.ts`). The legend, white on black, is a typewriter (`typeKey`). Everything typed after it, on the pale pages, is a small wet `blip` for a consonant and a lower `bloop` for a vowel, in key with the island. This is the one thing that repeats by itself and still makes a sound, so it's softer than anything else, and most letters are skipped: a sound for each would be a buzz, also when the words are fast forwarded. With reduced motion nothing is typed, so nothing is heard.

Sound effects are on by default. Music turns on with the tutorial, unless the player has ever chosen for themselves, and is off for anyone who played it before that. Both switches are in Settings and behind the speaker button on Home.

**Sounds of Mata Nui** fades in over Home once both switches are on and the gift is saved. Two pixel notes appear beside the pack with the two soft notes of `named`, then the reason for the gift fades in. With reduced motion everything fades in together. The player can swipe across this pack or choose “Open for me” immediately. The tear leads straight into the usual mask reveal, sounds and all.

To add one:

1. Describe it in `app/lib/sound/effects.ts` (the pack tear is in `tear.ts`, next to it). Effects are generated in the browser, so there are no files.
2. Add it to `scripts/sounds/page.ts`, run `yarn sounds:page`, and listen to `out/sounds.html` on a phone speaker as well as headphones. A phone plays almost nothing below 400 Hz.
3. Add it to the lists in `tests/soundEffects.test.ts`, which check that it ends and is in key.
4. Play it with `sound.play("name")` (`app/lib/sound/sound.ts`). It does nothing when sound is off, in the background, or before the player's first tap, so there's no need to check. It returns a function that stops it.

## Anti Patterns

Explicitly avoid:
- Dark themes, apart from [the prologue](#the-prologue)
- High-contrast black/white layouts
- Dense grids or data-table layouts
- Sharp corners or heavy borders
- Loud gradients, neon accents, or saturated UI chrome
- Admin-dashboard or productivity-app aesthetics

## Words and pictures

- The story is read by people who loved BIONICLE years ago. How it's written is in [IDENTITY.md](IDENTITY.md#the-voice).
- What a mask does in the game, its lore, and its history as a toy are separate parts of a page, each easy to tell from the others.
- A word they may only half remember comes with a picture, a color or a movement that explains it: a koli ball, a Rahi, a region's sign. The picture is never the only one to say something, and screen readers skip it.
- Nothing in the story nags, counts down or expires. Goals say what's close, never how much is left of everything.

## Shared vocabulary

Use these instead of writing a parallel version.

- **Buttons:** `<Button>` (`app/components/Button.tsx`), or `buttonClasses()` for a link. Variants `primary`, `secondary`, `quiet` (and `night`, for [the prologue](#the-prologue) only); sizes `sm` for cards and dialogs, `md` by default, `lg` for a screen's main action. While a press is being saved, set `busy` rather than `disabled`: a disabled button loses focus.
- **The bottom bar:** `<BottomNav>` (`app/components/BottomNav.tsx`). The button lights up with the tap, never once the page has loaded, and the page follows with [what the app already has](CACHE_STRATEGY.md#4-a-page-opens-at-once-with-what-this-tab-already-has), or its placeholders. If the player changes their mind, the light goes with them.
- **Page titles:** `<PageHeader>` (`app/components/PageHeader.tsx`).
- **Rarity colors:** `RARITY_STYLES` (`app/lib/rarityStyles.ts`).
- **X-ray:** the ice blues of `XRAY_TONES` (`app/lib/xray.ts`), for a mask seen through a pack and nothing else. They're the same for every mask, so they never give its color away.
- **Sound:** `sound.play()` (`app/lib/sound/sound.ts`), with the sounds in `app/lib/sound/effects.ts`. Never a new `AudioContext` or an `<audio>` element. See [Sound](#sound).
- **Player-facing names:** rarities, buffs, limits and colors come from `lib/labels.ts`, never the stored values. The sixteen characters' names, regions and colors come from `lib/company/cast.ts`, and what happens to them from `lib/story/text.ts`. Every other word of the Chronicle and the crab is in `lib/story/chronicleText.ts`, apart from the memories, which are in `lib/story/memories.ts` and, for the scenes of Naming day and The little shop, `lib/story/naming.ts` and `lib/story/littleShop.ts`. Which entry gets a small picture is in `lib/story/pictures.ts`.
- **Masks:** `<HeldMask>` (`app/components/HeldMask.tsx`) for one mask in 3D, and never more than one 3D mask on a page. `<MaskThumb>` for a row of small masks to pick from. They sit straight on the page with no tile behind them, and the picked one has a blue outline. `compact` leaves out the line under each, for the row on your own sheet, and `worn` adds a check. `colors` adds a small dot for each color, as in the Collection's strip: they're only for looking, never tapped on their own, and `label` has to name them too.
- **Friends:** `<FriendHead>` (`app/components/FriendHead.tsx`) draws a friend in the mask they wear, or as `<UndiscoveredShape>` if you haven't found it. `<ColorDots>` has one dot for each character who joined them and whom you've met. The dots follow Home's village order, with the Toa, Turaga and companion together in each village, as one picture with one label. `<AddFriend>` (`app/components/AddFriend.tsx`) is the question a friend's link asks. Every word is in `lib/friends/words.ts`. A level is only on the Friends page, a friend's sheet and in Settings.
- **Asking first:** `<AskFirst>` (`app/friends/components/AskFirst.tsx`), a quiet button that asks in its own place before it does something. A second sheet would close along with the first on Escape. `useAction` keeps one button's `busy` and error, and `<ErrorLine>` shows that under it.
- **Favorites:** `<FavoriteHeart>` (`app/components/FavoriteHeart.tsx`), a red pixel heart with a white edge, so that it shows on a red mask too. It sits on the top left of a mask, and `empty` is only its outline. It's a picture, so say it in words as well. Nothing else marks a favorite, and never a price tag. In the Collection, `<FavoriteControl>` (`app/collection/components/FavoriteControl.tsx`) sits under the rarity, a pill with the heart and one line under it. It holds its height, so nothing below jumps from mask to mask, and it isn't there at all for Vahi or before the memory. A choice shows at once and goes back if it can't be saved. Making a favorite plays `named` once it's saved, and undoing it is silent. `favorite` on `<MaskThumb>` adds the heart in the strip.
- **Shelves:** `<Shelves>` (`app/components/Shelf.tsx`) shows every Great and Noble Mask in its color, without Vahi. `onPick` makes each one a button. Its shadows are inside whatever moves, never around it.
- **Masks to discover:** `<UndiscoveredMasks>` (`app/components/UndiscoveredMasks.tsx`) is one gray shape with a question mark, and a line under it that changes as fewer are left (`undiscoveredLine` in `lib/labels.ts`). It stands for every mask the player hasn't found, and never gives a number. Its shape belongs to no real mask, so it never says which are missing.
- **Who wears it:** `<WearMaskButton>` (`app/components/WhoWearsIt.tsx`) asks who should wear a mask. `wearNotes` says beforehand what a choice changes for you: "You'll wear yours in gray." or "You'll put your old mask back on." A mask's card after a pack has no such button if a friend has the only copy.
- **Characters:** `<CharacterHead>` draws anyone in the mask they wear, with their own head and eyes. `<Reflection>` is only for you, on Home, your sheet and in a memory, see [above](#your-reflection). A mask whose drawing is too small for a head is worn larger with `maskScale` in `lib/staticData.ts`, as the Huna is. Anyone whose arrival hasn't been shown yet stays unnamed: "Someone", or a shape in the mist (`<ShapeInTheMist>`).
- **Your powers:** `<PowersSheet>` (`app/components/PowersSheet.tsx`) is the one place for what everyone gives together, with its words in `lib/powers.ts`. Once the player can have favorites (`hasFavorites` on the `CompanyView`), its row for Discovery is Favorite masks, as is the power of a Kaukau or a Ruru everywhere else. A row is a total, whoever gives it and a bar up to the limit, which fills once as the sheet opens. It's silent, and it never advises who should wear what. While you explore a region where something is still missing (`lacking` on the `CompanyView`), Color variants says what it does there. Time has a row only while you wear Vahi, and is never among what nobody gives, so nobody learns of it early. A line with a companion's part has two decimals: what they give is next to nothing, and the joke is that they mean it. Until a companion's arrival has been shown, the sheet leaves them out altogether, as even "Someone" with a hundredth would say who it is.
- **Saved sets:** `<SavedSets>` (`app/components/SavedSets.tsx`), the shrine. A set is known by your own head in it, with no name or number anywhere, accessible names included: those say your mask and the powers. One set is open at a time, with a column for each village and the companions below. An empty place is a dashed outline. Switching plays one `snap` once it's saved, however many masks change. Saving and opening a set are silent. Its words are in `lib/story/shrine.ts`.
- **The map:** `<IslandMap>` (`app/components/IslandMap.tsx`), the island from above over the whole screen, and `<IslandButton>` under the villages that opens it. Both are there only once the sixth alliance's scene is over. Touching a place, in the picture or in the list, only opens its card (`<RegionCard>`): the button on the card is what changes where you explore. The region you explore has an outline and a check on the map, and *Exploring now* in the list and on its card, so nothing depends on its color. Your head isn't on the map.
  - The list says and does everything the picture does, so screen readers and the keyboard pass the picture by. A card takes the focus, and gives it back to its place in the list.
  - The title sits centered over the island. The island and its surrounding water fit the space below it. `sea.png` continues the water 14 cells beyond each edge of `island.png`. The region outlines, names and touch targets all use the original island coordinates.
  - On desktop, the regions form one column beside the island. A card takes the list's place and scrolls independently if needed. Short windows and landscape phones use two columns of choices beside the island.
  - On a portrait phone the choices sit below the picture. A card covers the lower part of the screen, and the picture slides until the card's region is in view. With reduced motion the picture is simply there, and the map only fades in.
  - If a choice can't be saved, the card says why, or the map if the card is closed by then. If the map is closed too, the same words float above the navigation bar, so they're seen from anywhere on Home and nothing moves. If exploring isn't possible anymore, the map closes, and the focus goes to the pack.
  - A card shows the masks found in its two colors. It has no number, no empty places and no name of anything that isn't found.
  - Ga-Wahi's outline includes the whole bay up to the beach, so no line cuts between Ga-Koro and the shore.
  - The pictures are in `public/map/`, one pixel to a cell, and where things are in them is in `app/lib/islandLayout.ts`. They come from `map-art.py`, beside [the map's design](superpowers/specs/2026-12-31-mata-nui-exploration/map.html). `public/story/island.png` is only the button's picture. Every word is in `lib/exploration/words.ts`.
  - A region changes for good as its people get their masks. Six found in the Toa's color, and the Toa leaves something there (`<region>-toa.png`). Six in the Turaga's, and so does the Turaga (`-turaga`). With both, the village's lights come on too (`-lit`), and the card says what its pair of masks gives there. Nothing plays when it happens, and nothing says beforehand that it can. Screen readers hear it as the description of the region in the list.
  - Anywhere in a village, with everything left there, opens its own region. Elsewhere the closest one wins, so near a border it can be the neighbor's.
  - It's silent. Looking at a map is navigation, and the pack and the alliance scenes already have their sounds.
- **Where the next pack comes from:** `<Destination>` (`app/components/Destination.tsx`), a button over the upper right corner of the pack, only while you explore a region. It opens the map, and focus comes back to it. Its small picture is of that place: reeds by the water, embers over the lava, something green on a vine, sand on the wind, falling snow, crystals in the dark. One part of it moves, slowly and without end, in transforms and opacity only, and with reduced motion it stands still. It's small and pale, so the pack stays what you see first. It never asks anything before a pack, and it's silent.
- **Calling time forward:** `<TimeCall>` (`app/components/TimeCall.tsx`), under the pack timer while you wear Vahi. A secondary button, as the pack itself stays the main thing, and then one quiet line until a use returns. It has no sound or motion of its own: the pack it opens has both.
- **The crab:** `<Crab>` (`app/components/Crab.tsx`), `lg` on its card and `xs` in a line of text. It has no name until Naming day (`lib/story/naming.ts`). `<CrabWaiting>` (`app/components/CrabCard.tsx`) is the crab with a pack on Home: `<CrabCard>` for its own, and `<FriendPackCard>` for a friend's, signed "Sent by Lena". Lines from before that say "the crab". Its drawing is `public/crab/crab.png`, 384×384 with pixels of 8×8, so 48 across.
- **Scenes:** `<ScenePage>` (`app/components/ScenePage.tsx`) for a scene that plays and ends with Continue. It stands on `<SceneFrame>` (`app/components/SceneFrame.tsx`), the whole pale page with its colors, which holds the focus. Use that alone for one that waits for the player. `align="top"` keeps what's first in its place.
- **Regions:** `<RegionSign>` (`app/components/RegionSign.tsx`), always next to the region's name or someone from there. On Home the element stands under it (`elementOf` in `lib/labels.ts`).
- **Lessons:** `<Lesson>` (`app/components/Lesson.tsx`), for something the game explains once, next to the thing it's about. The words are in `lib/story/lessons.ts`. A page shows one at a time and it can be dismissed. It never covers anything, and `when` keeps it back while a pack, an arrival or a friend has the word. What a player may need again also has to be somewhere for good.
- **Passages:** `<Passage>` for a text of the story with more than one paragraph. `count` shows only its first letters, while it's typed.
- **Dialogs:** `<Sheet>` (`app/components/Sheet.tsx`) for a list or card over a page, with `usePopup` to open it. With `placement="bottom"`, as on your own sheet, it stands at the bottom of a phone's screen. It fades in with the blur behind it, over 200ms; the one for choosing a first Kanohi takes 333ms, and fades out the same way when it closes. A picture that's already on the page behind a dialog is there from its first frame (`priority` and `decoding="sync"` on `<ColoredMask>`). The page behind a dialog never scrolls, and is exactly where it was once the last one closes: `<Sheet>` sees to that, a dialog that fills the screen uses `useFullScreen`, and any other uses `useScrollLock`. `<SheetClose>` is the round button in a sheet's corner.
- **Stacking:** six `z-*` levels from `tailwind.config.ts`, lowest first: `raised` (within page content), `popover`, `nav` (bottom bar), `screen` (full screens), `dialog`, `veil`. Plain `z-0` and `z-10` are fine for local layering inside one component.
- **Shadows:** `shadow-soft` for cards and pills, `shadow-float` for what sits above them, and `drop-shadow-art` for mask and pack art (hold it back with `useMaskReady` on mask art). If something beside the art moves, add `transform-gpu` to the element with the shadow, or Safari cuts the shadow off in a square. If something inside the art is animated, put `drop-shadow-art-far` on an inner element and `drop-shadow-art-near` around it, as `<HeroImage>` does: they look the same, but Safari drops both shadows of `drop-shadow-art` for as long as the animation runs.
