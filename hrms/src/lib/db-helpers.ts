/**
 * Database-portability helpers.
 *
 * Workflow.mk Suite supports both PostgreSQL and MySQL (see
 * MYSQL_MIGRATION_GUIDE.md). A few Prisma query features behave
 * differently across the two connectors — this file centralizes those
 * differences so route code never has to special-case the database.
 */

const isPostgres = (process.env.DATABASE_URL ?? "").startsWith("postgres");

/**
 * Case-insensitive string filter, portable across PostgreSQL and MySQL.
 *
 * - PostgreSQL: Prisma requires an explicit `mode: 'insensitive'` flag on
 *   `contains` / `startsWith` / `equals` filters to get case-insensitive
 *   matching, because Postgres `text` columns compare case-sensitively.
 * - MySQL: the `mode` argument does not exist on Prisma's MySQL connector
 *   and throws `PrismaClientValidationError` if passed. MySQL's default
 *   `utf8mb4_unicode_ci` collation (set up in MYSQL_MIGRATION_GUIDE.md) is
 *   already case-insensitive, so no flag is needed — or allowed — there.
 *
 * Usage: `{ name: { contains: search, ...ciFilter() } }`
 */
export function ciFilter(): { mode?: "insensitive" } {
  return isPostgres ? { mode: "insensitive" } : {};
}
