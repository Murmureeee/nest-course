generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model Note {
  id   String @id @default(uuid(7)) @db.Uuid
  text String

  @@map("notes")
}
