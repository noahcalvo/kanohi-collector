"use client";

import { createContext } from "react";
import type { EyeColor } from "../../lib/company/eyeColors";

/** Each page supplies your saved color. A friend's portrait supplies theirs. */
export const PlayerEyes = createContext<EyeColor>("default");
