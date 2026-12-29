import { Prisma, PrismaClient } from "@prisma/client";
import { databaseNames, missingNames } from "./databaseCheck";

// Runs in every build. Merging deploys the code but not its prisma/*.sql file, so this stops
// the live site from getting code that its database isn't ready for.
// Previews share that database, but no players see them, so they only get a warning.

async function findProblem(): Promise<string | null> {
  const prisma = new PrismaClient();
  try {
    // Where Prisma looks for the tables
    const url = new URL(process.env.DATABASE_URL ?? "");
    const schema = url.searchParams.get("schema") ?? "public";
    const missing = missingNames(Prisma.dmmf.datamodel, await databaseNames(prisma, schema));
    if (missing.length === 0) return null;
    return [
      "The database is missing:",
      ...missing.map((name) => `  ${name}`),
      "Run the new prisma/*.sql file on it, then redeploy.",
      'See "Changing the database" in README.md.',
    ].join("\n");
  } catch (error) {
    return `Couldn't check the database. ${error instanceof Error ? error.message : error}`;
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const vercelEnv = process.env.VERCEL_ENV;
  if (!vercelEnv) {
    console.log("Not on Vercel, so the database isn't checked.");
    return;
  }
  const problem = await findProblem();
  if (!problem) {
    console.log("The database has everything in schema.prisma.");
  } else if (vercelEnv === "production") {
    console.error(problem);
    process.exitCode = 1;
  } else {
    console.warn(`This would stop a production build.\n${problem}`);
  }
}

main();
