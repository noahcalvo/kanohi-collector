import { SHRINE_WORDS } from "../../lib/story/shrine";
import { Passage } from "./Passage";
import { ScenePage } from "./ScenePage";

const TEXT_AT_MS = 400;
const CONTINUE_AT_MS = 2800;

/** You notice the shrine. Only words, and silent: it introduces a tool, and nobody speaks. */
export function ShrineScene(page: { more: boolean; onDone: () => void; onSkip: () => void }) {
  return (
    <ScenePage label={SHRINE_WORDS.title} continueAt={CONTINUE_AT_MS} {...page}>
      {({ fadeAt }) => {
        const { className, style } = fadeAt(TEXT_AT_MS);
        return (
          <div className={className} style={style}>
            <Passage text={SHRINE_WORDS.scene} className="max-w-[32ch] text-[17px]" />
          </div>
        );
      }}
    </ScenePage>
  );
}
