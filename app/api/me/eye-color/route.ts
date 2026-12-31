import { z } from "zod";
import { friendsRoute } from "../../../../lib/api/friendsRoute";
import { isEyeColor, type EyeColor } from "../../../../lib/company/eyeColors";
import { prismaStore } from "../../../../lib/store/prismaStore";

const schema = z.object({ color: z.custom<EyeColor>(isEyeColor) }).strict();

export async function PATCH(request: Request) {
  return friendsRoute(request, "PATCH /api/me/eye-color", async ({ isGuest, userId }) => {
    const { color } = schema.parse(await request.json());
    const player = await prismaStore.getOrCreateUser(isGuest, userId);
    await prismaStore.saveEyeColor(player.id, color);
    return { eye_color: color };
  });
}
