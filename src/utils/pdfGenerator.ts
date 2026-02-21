/**
 * Utilidad para generar PDFs de reportes individuales
 * Genera un PDF mostrando las deudas pendientes de un miembro
 */

import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { Member } from '@/src/database/models'
import { Household } from '@/src/store/householdStore'
import { Payment } from '@/src/store/paymentStore'
import { formatCurrency, formatDateFull, getCategoryLabel } from './formatting'

/**
 * Interfaz para los datos de deudas procesados
 */
interface DebtItem {
  toMemberName: string
  description: string
  category: string
  amount: number
}

/**
 * Generar reporte PDF individual para un miembro
 * @param member - Miembro del cual generar el reporte
 * @param household - Household actual
 * @param payments - Array de todos los pagos
 * @param allMembers - Array de todos los miembros (para resolver nombres)
 */
export async function generateMemberReportPDF(
  member: Member,
  household: Household,
  payments: Payment[],
  allMembers: Member[]
): Promise<void> {
  // 1. Crear Map de miembros para búsqueda O(1)
  const memberMap = new Map(allMembers.map(m => [m.id, m]))

  // 2. Filtrar pagos pendientes del miembro (lo que debe)
  const memberDebts = payments
    .filter(
      p =>
        p.fromMemberId === member.id &&
        p.householdId === household.id &&
        p.status === 'pending'
    )
    .map(p => ({
      toMemberName: memberMap.get(p.toMemberId)?.name || 'Desconocido',
      description: p.description,
      category: p.category || 'other',
      amount: p.amount
    }))

  // 3. Calcular total adeudado
  const totalDebt = memberDebts.reduce((sum, debt) => sum + debt.amount, 0)

  // 4. Generar HTML del reporte
  const htmlContent = generateHTMLReport(
    household.name,
    member.name,
    memberDebts,
    totalDebt,
    household.currency
  )

  // 5. Generar PDF desde HTML
  const { uri } = await Print.printToFileAsync({ html: htmlContent })

  // 6. Compartir PDF
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Reporte de ${member.name}`,
      UTI: 'com.adobe.pdf'
    })
  }
}

/**
 * Generar HTML del reporte PDF
 */
function generateHTMLReport(
  householdName: string,
  memberName: string,
  debts: DebtItem[],
  totalDebt: number,
  currency: string
): string {
  const today = formatDateFull(Date.now())

  // Construir filas de la tabla de deudas
  const tableRows = debts
    .map(
      debt => `
    <tr>
      <td>${escapeHtml(debt.toMemberName)}</td>
      <td>${escapeHtml(debt.description)}</td>
      <td>${getCategoryLabel(debt.category)}</td>
      <td style="text-align: right; font-weight: bold;">
        ${formatCurrency(debt.amount, currency)}
      </td>
    </tr>
  `
    )
    .join('')

  // HTML completo del reporte
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            padding: 40px;
            color: #1B1B1F;
            line-height: 1.6;
          }

          .header {
            text-align: center;
            margin-bottom: 40px;
            border-bottom: 3px solid #6200EE;
            padding-bottom: 20px;
          }

          .header h1 {
            color: #6200EE;
            font-size: 28px;
            margin-bottom: 5px;
            font-weight: 700;
          }

          .header p {
            color: #757575;
            font-size: 14px;
            margin: 5px 0;
          }

          .info-section {
            margin-bottom: 30px;
          }

          .info-section h2 {
            color: #1B1B1F;
            font-size: 18px;
            margin-bottom: 10px;
            font-weight: 600;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }

          thead {
            background-color: #F5F5F5;
          }

          th {
            color: #1B1B1F;
            font-weight: 600;
            padding: 12px;
            text-align: left;
            border-bottom: 2px solid #6200EE;
            font-size: 13px;
          }

          td {
            padding: 10px 12px;
            border-bottom: 1px solid #EEEEEE;
            font-size: 13px;
          }

          tbody tr:hover {
            background-color: #FAFAFA;
          }

          .total-row {
            background-color: #FFF3E0;
            font-weight: 600;
            font-size: 14px;
          }

          .total-row td {
            padding: 15px 12px;
            border-bottom: 2px solid #FF9800;
            border-top: 2px solid #FF9800;
          }

          .total-row td:last-child {
            color: #B00020;
            font-size: 16px;
          }

          .empty-state {
            text-align: center;
            padding: 40px;
            background-color: #E8F5E9;
            border-radius: 8px;
            color: #2E7D32;
            font-size: 16px;
            margin-top: 20px;
          }

          .footer {
            margin-top: 40px;
            text-align: center;
            color: #BDBDBD;
            font-size: 11px;
            border-top: 1px solid #EEEEEE;
            padding-top: 20px;
          }
        </style>
      </head>
      <body>
        <!-- Header -->
        <div class="header">
          <h1>${escapeHtml(householdName)}</h1>
          <p>Reporte de Deudas Individuales</p>
          <p>Fecha de generación: ${today}</p>
        </div>

        <!-- Member Info -->
        <div class="info-section">
          <h2>Reporte para: ${escapeHtml(memberName)}</h2>
        </div>

        <!-- Debts Table or Empty State -->
        ${
          debts.length > 0
            ? `
          <table>
            <thead>
              <tr>
                <th style="width: 20%;">A quién debe</th>
                <th style="width: 35%;">Descripción</th>
                <th style="width: 20%;">Categoría</th>
                <th style="width: 25%; text-align: right;">Monto</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
              <tr class="total-row">
                <td colspan="3" style="text-align: right;">TOTAL ADEUDADO:</td>
                <td style="text-align: right;">
                  ${formatCurrency(totalDebt, currency)}
                </td>
              </tr>
            </tbody>
          </table>
        `
            : `
          <div class="empty-state">
            <p>✓ ¡Excelente!</p>
            <p>No tienes deudas pendientes.</p>
          </div>
        `
        }

        <!-- Footer -->
        <div class="footer">
          <p>Generado por Household App</p>
        </div>
      </body>
    </html>
  `
}

/**
 * Escapar caracteres especiales HTML
 */
function escapeHtml(text: string): string {
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }
  return text.replace(/[&<>"']/g, char => map[char])
}
