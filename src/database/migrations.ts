// src/database/migrations.ts
import { schemaMigrations } from '@nozbe/watermelondb/Schema/migrations'

export default schemaMigrations({
  migrations: [
    {
      toVersion: 2,
      steps: [
        {
          type: 'addColumns',
          table: 'expenses',
          columns: [
            { name: 'receipt_uri', type: 'string', isOptional: true }
          ]
        }
      ]
    }
  ],
})