import type { PrismaClient } from "@prisma/client";

/** The parts of `Prisma.dmmf.datamodel` that say what the database needs. */
type Named = { name: string; dbName?: string | null };
type Datamodel = {
  models: readonly (Named & { fields: readonly (Named & { kind: string })[] })[];
  enums: readonly (Named & { values: readonly Named[] })[];
};

const inDatabase = ({ name, dbName }: Named) => dbName ?? name;

/** The columns ("Table.column") and enum values ("Enum.VALUE") that aren't in `found`. */
export function missingNames(datamodel: Datamodel, found: string[]): string[] {
  const needed = [
    ...datamodel.models.flatMap((model) =>
      model.fields
        // A relation, not a column
        .filter((field) => field.kind !== "object")
        .map((field) => `${inDatabase(model)}.${inDatabase(field)}`),
    ),
    ...datamodel.enums.flatMap((type) =>
      type.values.map((value) => `${inDatabase(type)}.${inDatabase(value)}`),
    ),
  ];
  const names = new Set(found);
  return needed.filter((name) => !names.has(name));
}

/** Every column and enum value in the database, named the same way. Only reads. */
export async function databaseNames(prisma: PrismaClient, schema: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ name: string }[]>`
    SELECT table_name::text || '.' || column_name::text AS name
    FROM information_schema.columns
    WHERE table_schema = ${schema}
    UNION ALL
    SELECT pg_type.typname::text || '.' || pg_enum.enumlabel::text
    FROM pg_enum
    JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    JOIN pg_namespace ON pg_namespace.oid = pg_type.typnamespace
    WHERE pg_namespace.nspname = ${schema}
  `;
  return rows.map((row) => row.name);
}
