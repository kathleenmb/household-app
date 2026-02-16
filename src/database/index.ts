import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'
import migrations from './migrations'
import schema from './schema'

// Importar modelos
import {
  Expense,
  Household,
  Member,
  Payment
} from './models'

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  jsi: false, // No usar JSI en Expo
  onSetUpError: (error) => {
    console.error('Database setup error:', error)
  }
})

export const database = new Database({
  adapter,
  modelClasses: [
    Household,
    Member,
    Expense,
    Payment,
  ],
})