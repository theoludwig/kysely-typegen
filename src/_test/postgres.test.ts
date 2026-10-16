import { PGlite } from "@electric-sql/pglite"
import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql"
import { PostgreSqlContainer } from "@testcontainers/postgresql"
import { Kysely, PGliteDialect, PostgresDialect } from "kysely"
import { PostgresJSDialect } from "kysely-postgres-js"
import { after, before, describe, it } from "node:test"
import pg from "pg"
import postgres from "postgres"

import { KyselyTypegenPostgresDialect } from "../postgres.ts"
import { createSchema, POSTGRES_IMAGE } from "./_postgres.ts"
import "./_setup.ts"

describe("typegen PostgreSQL", () => {
  let container: StartedPostgreSqlContainer
  let database: Kysely<any>

  before(async () => {
    container = await new PostgreSqlContainer(POSTGRES_IMAGE).start()
    database = new Kysely<any>({
      dialect: new PostgresJSDialect({
        postgres: postgres({
          database: container.getDatabase(),
          host: container.getHost(),
          port: container.getPort(),
          user: container.getUsername(),
          password: container.getPassword(),
        }),
      }),
    })
    await createSchema(database)
  })

  after(async () => {
    await database.destroy()
    await container.stop()
  })

  it("generate types matching snapshot (kysely-postgres-js)", async (testContext) => {
    // Arrange - Given
    const databaseTypegen = new KyselyTypegenPostgresDialect({ database })

    // Act - When
    const result = await databaseTypegen.typegen()

    // Assert - Then
    testContext.assert.snapshot({
      lines: result.lines,
      tablesCount: result.tables.length,
      enumsCount: result.enums.length,
      inlineEnumsCount: result.inlineEnums.size,
    })
  })

  it("generate types matching snapshot (pg)", async (testContext) => {
    // Arrange - Given
    const databasePg = new Kysely<any>({
      dialect: new PostgresDialect({
        pool: new pg.Pool({
          database: container.getDatabase(),
          host: container.getHost(),
          port: container.getPort(),
          user: container.getUsername(),
          password: container.getPassword(),
        }),
      }),
    })
    const databaseTypegen = new KyselyTypegenPostgresDialect({ database: databasePg })

    // Act - When
    const result = await databaseTypegen.typegen()
    await databasePg.destroy()

    // Assert - Then
    testContext.assert.snapshot({
      lines: result.lines,
      tablesCount: result.tables.length,
      enumsCount: result.enums.length,
      inlineEnumsCount: result.inlineEnums.size,
    })
  })
})

describe("typegen PGlite", () => {
  let database: Kysely<any>

  before(async () => {
    database = new Kysely<any>({
      dialect: new PGliteDialect({
        pglite: new PGlite(),
      }),
    })
    await createSchema(database)
  })

  after(async () => {
    await database.destroy()
  })

  it("generate types matching snapshot", async (testContext) => {
    // Arrange - Given
    const databaseTypegen = new KyselyTypegenPostgresDialect({ database })

    // Act - When
    const result = await databaseTypegen.typegen()

    // Assert - Then
    testContext.assert.snapshot({
      lines: result.lines,
      tablesCount: result.tables.length,
      enumsCount: result.enums.length,
      inlineEnumsCount: result.inlineEnums.size,
    })
  })
})
