-- One atomic, repeatable data change. Each wearer must have a distinct color.
DO $$
BEGIN
  -- When both copies are in use, keep Nuju in light gray and keep the
  -- player's Matatu (and its storage power) by giving it standard gray.
  WITH moved AS (
    UPDATE "CompanyMember" AS player
    SET color = 'standard'
    FROM "CompanyMember" AS nuju
    WHERE player."userId" = nuju."userId"
      AND player.character = 'you' AND nuju.character = 'nuju'
      AND player."maskId" = '12' AND nuju."maskId" = '12'
      AND player.color IN ('white', 'light gray')
      AND nuju.color IN ('white', 'light gray')
    RETURNING player."userId"
  )
  UPDATE "UserMask"
  SET "unlockedColors" = array_prepend('standard', "unlockedColors")
  WHERE "maskId" = '12' AND "userId" IN (SELECT "userId" FROM moved)
    AND NOT ('standard' = ANY("unlockedColors"));

  UPDATE "CompanyMember" SET color = 'light gray'
  WHERE "maskId" = '12' AND color = 'white';

  UPDATE "UserMask"
  SET "equippedColor" = CASE WHEN "equippedColor" = 'white' THEN 'light gray' ELSE "equippedColor" END,
      "unlockedColors" = CASE
        WHEN 'light gray' = ANY("unlockedColors") THEN array_remove("unlockedColors", 'white')
        ELSE array_replace("unlockedColors", 'white', 'light gray')
      END
  WHERE "maskId" = '12' AND ("equippedColor" = 'white' OR 'white' = ANY("unlockedColors"));

  -- Retried opens return these snapshots, including colors found before the pull.
  UPDATE "PackOpenPull"
  SET color = CASE WHEN color = 'white' THEN 'light gray' ELSE color END,
      "unlockedColors" = CASE
        WHEN 'light gray' = ANY("unlockedColors") THEN array_remove("unlockedColors", 'white')
        ELSE array_replace("unlockedColors", 'white', 'light gray')
      END
  WHERE "maskId" = '12' AND (color = 'white' OR 'white' = ANY("unlockedColors"));
END $$;
