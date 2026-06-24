// Sheet contract: column A = Nombre, column B = Confirmacion, column C = Restriccion, row 1 = headers.
// Share the spreadsheet with GOOGLE_SERVICE_ACCOUNT_EMAIL as an Editor before use.

import { google } from 'googleapis';

function readEnv() {
  const id = import.meta.env.GOOGLE_SHEETS_ID;
  const email = import.meta.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = import.meta.env.GOOGLE_PRIVATE_KEY;
  const tab = import.meta.env.GOOGLE_SHEETS_TAB_NAME || 'Invitados';
  if (!id || !email || !key) return null;
  return { id, email, key: key.replace(/\\n/g, '\n'), tab };
}

const normalize = (s: string) =>
  s.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export async function confirmGuest(
  nombre: string,
  restriccion: string = '',
): Promise<
  | { status: 'ok' }
  | { status: 'not_found' }
  | { status: 'not_configured' }
  | { status: 'error'; message: string }
> {
  const env = readEnv();
  if (!env) return { status: 'not_configured' };

  try {
    const auth = new google.auth.JWT({
      email: env.email,
      key: env.key,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    const sheets = google.sheets({ version: 'v4', auth });

    const { data } = await sheets.spreadsheets.values.get({
      spreadsheetId: env.id,
      range: `${env.tab}!A:C`,
    });

    const rows = data.values ?? [];
    const target = normalize(nombre);
    const idx = rows.findIndex((r, i) => i > 0 && r[0] && normalize(r[0]) === target);

    if (idx === -1) return { status: 'not_found' };

    await sheets.spreadsheets.values.update({
      spreadsheetId: env.id,
      range: `${env.tab}!B${idx + 1}:C${idx + 1}`,
      valueInputOption: 'RAW',
      requestBody: { values: [['Confirmado', restriccion]] },
    });

    return { status: 'ok' };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { status: 'error', message };
  }
}
