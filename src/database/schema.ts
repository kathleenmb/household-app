// src/database/schema.ts
import { appSchema, tableSchema } from '@nozbe/watermelondb'

export default appSchema({
  version: 2,
  tables: [
    tableSchema({
      name: 'households',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'distribution_model', type: 'string' }, // 'equal', 'proportional', 'mixed'
        { name: 'share_code', type: 'string' }, // UUID para compartir entre dispositivos
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'members',
      columns: [
        { name: 'household_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'monthly_income', type: 'number', isOptional: true },
        { name: 'role', type: 'string' }, // 'admin', 'member'
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'expenses',
      columns: [
        { name: 'household_id', type: 'string', isIndexed: true },
        { name: 'category', type: 'string' },
        { name: 'amount', type: 'number' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'paid_by_id', type: 'string', isIndexed: true },
        { name: 'date', type: 'number', isIndexed: true },
        { name: 'distribution_data', type: 'string' }, // JSON stringificado
        { name: 'receipt_uri', type: 'string', isOptional: true },
        { name: 'status', type: 'string' }, // 'pending', 'paid', 'disputed'
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'payments',
      columns: [
        { name: 'expense_id', type: 'string', isIndexed: true },
        { name: 'from_member_id', type: 'string', isIndexed: true },
        { name: 'to_member_id', type: 'string', isIndexed: true },
        { name: 'amount', type: 'number' },
        { name: 'due_date', type: 'number' },
        { name: 'paid_date', type: 'number', isOptional: true },
        { name: 'status', type: 'string' }, // 'pending', 'paid', 'overdue'
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
  ]
})