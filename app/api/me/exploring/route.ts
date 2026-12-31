import { z } from "zod";
import { friendsRoute } from "../../../../lib/api/friendsRoute";
import { chooseRegion } from "../../../../lib/exploration/chooseRegion";
import { REGIONS, type RegionKey } from "../../../../lib/exploration/regions";

const isRegionKey = (key: unknown) => REGIONS.some((region) => region.key === key);
const schema = z.object({ region: z.custom<RegionKey>(isRegionKey).nullable() }).strict();

export async function PATCH(request: Request) {
  return friendsRoute(request, "PATCH /api/me/exploring", async ({ isGuest, userId }) => {
    const { region } = schema.parse(await request.json());
    return { exploring: await chooseRegion(isGuest, userId, region) };
  });
}
