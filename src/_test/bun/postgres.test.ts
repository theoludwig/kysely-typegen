import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql"
import { PostgreSqlContainer } from "@testcontainers/postgresql"
import Bun from "bun"
import { afterAll, beforeAll, describe, expect, it } from "bun:test"
import { Kysely } from "kysely"
import { PostgresJSDialect } from "kysely-postgres-js"

import { KyselyTypegenPostgresDialect } from "../../postgres.ts"
import { createSchema, POSTGRES_IMAGE } from "../_postgres.ts"

const CONTAINER_START_TIMEOUT_MILLISECONDS = 120_000

describe("typegen PostgreSQL (Bun.SQL)", () => {
  let container: StartedPostgreSqlContainer
  let database: Kysely<any>

  beforeAll(async () => {
    container = await new PostgreSqlContainer(POSTGRES_IMAGE).start()
    database = new Kysely<any>({
      dialect: new PostgresJSDialect({
        postgres: new Bun.SQL({
          adapter: "postgres",
          database: container.getDatabase(),
          hostname: container.getHost(),
          port: container.getPort(),
          username: container.getUsername(),
          password: container.getPassword(),
        }),
      }),
    })
    await createSchema(database)
  }, CONTAINER_START_TIMEOUT_MILLISECONDS)

  afterAll(async () => {
    await database.destroy()
    await container.stop()
  })

  it("generate types matching snapshot", async () => {
    // Arrange - Given
    const databaseTypegen = new KyselyTypegenPostgresDialect({ database })

    // Act - When
    const result = await databaseTypegen.typegen()

    // Assert - Then
    expect({
      lines: result.lines,
      tablesCount: result.tables.length,
      enumsCount: result.enums.length,
      inlineEnumsCount: result.inlineEnums.size,
    }).toMatchSnapshot()
  })
})
