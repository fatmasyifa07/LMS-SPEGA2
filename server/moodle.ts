import db from './db.ts';

export interface MoodlePublicConfig {
  mode: 'DEMO_MODE' | 'MOODLE_LIVE';
  base_url: string;
  ws_endpoint: string;
  service_name: string;
  has_token: boolean;
  connection_status: string;
  last_sync_at: string | null;
}

interface MoodleConfigRow {
  id: number;
  mode: 'DEMO_MODE' | 'MOODLE_LIVE';
  base_url: string;
  ws_endpoint: string;
  service_name: string;
  encrypted_token: string;
  connection_status: string;
  last_sync_at: string | null;
}

function getEffectiveToken(row: MoodleConfigRow): string {
  if (process.env.MOODLE_WS_TOKEN && process.env.MOODLE_WS_TOKEN.trim().length > 0) {
    return process.env.MOODLE_WS_TOKEN.trim();
  }
  return row.encrypted_token || '';
}

function getEffectiveBaseUrl(row: MoodleConfigRow): string {
  if (process.env.MOODLE_BASE_URL && process.env.MOODLE_BASE_URL.trim().length > 0) {
    return process.env.MOODLE_BASE_URL.trim().replace(/\/+$/, '');
  }
  return (row.base_url || '').trim().replace(/\/+$/, '');
}

export function getPublicMoodleConfig(): MoodlePublicConfig {
  const row = db.prepare('SELECT * FROM moodle_config WHERE id = 1').get() as MoodleConfigRow | undefined;
  if (!row) {
    return {
      mode: 'DEMO_MODE',
      base_url: '',
      ws_endpoint: '/webservice/rest/server.php',
      service_name: 'smp_lms_webservice',
      has_token: false,
      connection_status: 'Belum Terhubung (Mode Demonstrasi)',
      last_sync_at: null,
    };
  }
  const token = getEffectiveToken(row);
  const baseUrl = getEffectiveBaseUrl(row);
  return {
    mode: row.mode,
    base_url: baseUrl,
    ws_endpoint: row.ws_endpoint,
    service_name: row.service_name,
    has_token: token.length > 0,
    connection_status: row.connection_status,
    last_sync_at: row.last_sync_at,
  };
}

export function validateMoodleBaseUrl(rawUrl: string): { valid: boolean; normalized?: string; error?: string } {
  if (!rawUrl.trim()) {
    return { valid: true, normalized: '' };
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, error: 'URL Moodle harus menggunakan protokol http:// atau https://' };
    }
    const host = parsed.hostname.toLowerCase();
    // Block cloud metadata endpoint
    if (host === '169.254.169.254' || host === 'metadata.google.internal') {
      return { valid: false, error: 'Host tidak diizinkan untuk integrasi Moodle.' };
    }
    return { valid: true, normalized: `${parsed.protocol}//${parsed.host}${parsed.pathname}`.replace(/\/+$/, '') };
  } catch {
    return { valid: false, error: 'Format Moodle Base URL tidak valid.' };
  }
}

export async function callMoodleRestApi(
  wsfunction: string,
  params: Record<string, string | number> = {}
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const row = db.prepare('SELECT * FROM moodle_config WHERE id = 1').get() as MoodleConfigRow | undefined;
  if (!row) {
    return { ok: false, error: 'Konfigurasi Moodle belum tersedia.' };
  }
  const baseUrl = getEffectiveBaseUrl(row);
  const token = getEffectiveToken(row);

  if (!baseUrl || !token) {
    return {
      ok: false,
      error: 'Server Moodle belum dikonfigurasi (Base URL atau API Token kosong). Sistem beroperasi pada Mode Demonstrasi.',
    };
  }

  const check = validateMoodleBaseUrl(baseUrl);
  if (!check.valid || !check.normalized) {
    return { ok: false, error: check.error || 'URL Moodle tidak valid.' };
  }

  const endpoint = row.ws_endpoint.startsWith('/') ? row.ws_endpoint : `/${row.ws_endpoint}`;
  const targetUrl = new URL(`${check.normalized}${endpoint}`);
  const form = new URLSearchParams();
  form.set('wstoken', token);
  form.set('wsfunction', wsfunction);
  form.set('moodlewsrestformat', 'json');
  for (const [k, v] of Object.entries(params)) {
    form.set(k, String(v));
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(targetUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!resp.ok) {
      return { ok: false, error: `Moodle REST API merespons HTTP ${resp.status}` };
    }
    const json = (await resp.json()) as Record<string, unknown>;
    if (json && typeof json === 'object' && 'exception' in json) {
      return { ok: false, error: `Moodle Exception: ${String(json.message || json.exception)}` };
    }
    return { ok: true, data: json };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Koneksi gagal';
    return { ok: false, error: `Gagal terhubung ke server Moodle: ${msg}` };
  }
}

export async function testMoodleConnection(): Promise<{ connected: boolean; status: string; siteInfo?: unknown }> {
  const row = db.prepare('SELECT * FROM moodle_config WHERE id = 1').get() as MoodleConfigRow | undefined;
  const baseUrl = row ? getEffectiveBaseUrl(row) : '';
  const token = row ? getEffectiveToken(row) : '';

  if (!baseUrl || !token) {
    const status = 'Belum Terhubung (Mode Demonstrasi)';
    db.prepare(
      "UPDATE moodle_config SET mode = 'DEMO_MODE', connection_status = ?, updated_at = datetime('now') WHERE id = 1"
    ).run(status);
    db.prepare(
      'INSERT INTO moodle_sync_logs (sync_type, status, records_processed, message) VALUES (?, ?, ?, ?)'
    ).run('CONNECTION_TEST', 'DEMO_MODE', 0, 'Konfigurasi server Moodle belum diisi. Sistem tetap berjalan menggunakan database lokal Mode Demonstrasi.');
    return { connected: false, status };
  }

  const res = await callMoodleRestApi('core_webservice_get_site_info');
  if (!res.ok) {
    const status = `Gagal Terhubung: ${res.error}`;
    db.prepare(
      "UPDATE moodle_config SET connection_status = ?, updated_at = datetime('now') WHERE id = 1"
    ).run(status);
    db.prepare(
      'INSERT INTO moodle_sync_logs (sync_type, status, records_processed, message) VALUES (?, ?, ?, ?)'
    ).run('CONNECTION_TEST', 'FAILED', 0, res.error || 'Koneksi ditolak.');
    return { connected: false, status };
  }

  const info = res.data as { sitename?: string; release?: string };
  const status = `Terhubung ke ${info.sitename || 'Moodle'} (${info.release || 'REST API'})`;
  db.prepare(
    "UPDATE moodle_config SET mode = 'MOODLE_LIVE', connection_status = ?, last_sync_at = datetime('now'), updated_at = datetime('now') WHERE id = 1"
  ).run(status);
  db.prepare(
    'INSERT INTO moodle_sync_logs (sync_type, status, records_processed, message) VALUES (?, ?, ?, ?)'
  ).run('CONNECTION_TEST', 'SUCCESS', 1, status);

  return { connected: true, status, siteInfo: res.data };
}

export interface ExportableQuestion {
  id: number;
  question_type: string;
  prompt: string;
  options_json: string;
  answer_key_json: string;
  explanation: string;
  tp_code: string;
  difficulty: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function exportQuestionsToMoodleXml(questions: ExportableQuestion[]): string {
  const items = questions.map((q) => {
    const options = JSON.parse(q.options_json || '[]') as unknown[];
    const answerKey = JSON.parse(q.answer_key_json || '""');

    if (q.question_type === 'PG' || q.question_type === 'PG_KOMPLEKS') {
      const isSingle = q.question_type === 'PG';
      const correctSet = new Set(Array.isArray(answerKey) ? answerKey.map(String) : [String(answerKey)]);
      const frac = isSingle ? 100 : Math.round(100 / Math.max(1, correctSet.size));
      const answersXml = (options as string[])
        .map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isCorrect = correctSet.has(opt) || correctSet.has(letter) || correctSet.has(String(idx));
          return `    <answer fraction="${isCorrect ? frac : 0}" format="html">
      <text><![CDATA[<p>${opt}</p>]]></text>
      <feedback format="html"><text><![CDATA[${isCorrect ? q.explanation : ''}]]></text></feedback>
    </answer>`;
        })
        .join('\n');

      return `  <question type="multichoice">
    <name><text>${escapeXml(`${q.tp_code} - Soal #${q.id}`)}</text></name>
    <questiontext format="html"><text><![CDATA[<p>${q.prompt}</p>]]></text></questiontext>
    <generalfeedback format="html"><text><![CDATA[<p>${q.explanation}</p>]]></text></generalfeedback>
    <defaultgrade>1.0000000</defaultgrade>
    <single>${isSingle ? 'true' : 'false'}</single>
    <shuffleanswers>true</shuffleanswers>
${answersXml}
  </question>`;
    }

    if (q.question_type === 'BENAR_SALAH') {
      const ansBool = String(answerKey).toLowerCase() === 'true' || String(answerKey).toLowerCase() === 'benar';
      return `  <question type="truefalse">
    <name><text>${escapeXml(`${q.tp_code} - Soal #${q.id}`)}</text></name>
    <questiontext format="html"><text><![CDATA[<p>${q.prompt}</p>]]></text></questiontext>
    <generalfeedback format="html"><text><![CDATA[<p>${q.explanation}</p>]]></text></generalfeedback>
    <answer fraction="${ansBool ? 100 : 0}" format="moodle_auto_format"><text>true</text></answer>
    <answer fraction="${!ansBool ? 100 : 0}" format="moodle_auto_format"><text>false</text></answer>
  </question>`;
    }

    if (q.question_type === 'ISIAN_SINGKAT') {
      return `  <question type="shortanswer">
    <name><text>${escapeXml(`${q.tp_code} - Soal #${q.id}`)}</text></name>
    <questiontext format="html"><text><![CDATA[<p>${q.prompt}</p>]]></text></questiontext>
    <generalfeedback format="html"><text><![CDATA[<p>${q.explanation}</p>]]></text></generalfeedback>
    <answer fraction="100" format="moodle_auto_format"><text>${escapeXml(String(answerKey))}</text></answer>
  </question>`;
    }

    if (q.question_type === 'MENJODOHKAN') {
      const pairs = (options as Array<{ left: string; right: string }>) || [];
      const subqXml = pairs
        .map(
          (p) => `    <subquestion format="html">
      <text><![CDATA[<p>${p.left}</p>]]></text>
      <answer><text>${escapeXml(p.right)}</text></answer>
    </subquestion>`
        )
        .join('\n');
      return `  <question type="matching">
    <name><text>${escapeXml(`${q.tp_code} - Soal #${q.id}`)}</text></name>
    <questiontext format="html"><text><![CDATA[<p>${q.prompt}</p>]]></text></questiontext>
${subqXml}
  </question>`;
    }

    return `  <question type="essay">
    <name><text>${escapeXml(`${q.tp_code} - Soal #${q.id}`)}</text></name>
    <questiontext format="html"><text><![CDATA[<p>${q.prompt}</p>]]></text></questiontext>
    <generalfeedback format="html"><text><![CDATA[<p>${q.explanation}</p>]]></text></generalfeedback>
    <graderinfo format="html"><text><![CDATA[<p>Kunci/Rubrik: ${String(answerKey)}</p>]]></text></graderinfo>
  </question>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<quiz>\n${items.join('\n')}\n</quiz>\n`;
}

export function exportQuestionsToGift(questions: ExportableQuestion[]): string {
  return questions
    .map((q) => {
      const options = JSON.parse(q.options_json || '[]') as unknown[];
      const answerKey = JSON.parse(q.answer_key_json || '""');
      const title = `::${q.tp_code}_Q${q.id}::`;
      const prompt = q.prompt.replace(/([~=#{}:])/g, '\\$1');

      if (q.question_type === 'PG') {
        const opts = (options as string[])
          .map((opt) => {
            const clean = opt.replace(/([~=#{}:])/g, '\\$1');
            return opt === String(answerKey) ? `=${clean}` : `~${clean}`;
          })
          .join(' ');
        return `${title} ${prompt} { ${opts} #${q.explanation} }`;
      }

      if (q.question_type === 'BENAR_SALAH') {
        const isTrue = String(answerKey).toLowerCase() === 'true' || String(answerKey).toLowerCase() === 'benar';
        return `${title} ${prompt} {${isTrue ? 'TRUE' : 'FALSE'}}`;
      }

      if (q.question_type === 'ISIAN_SINGKAT') {
        return `${title} ${prompt} { =${String(answerKey)} }`;
      }

      if (q.question_type === 'MENJODOHKAN') {
        const pairs = (options as Array<{ left: string; right: string }>) || [];
        const body = pairs.map((p) => `=${p.left} -> ${p.right}`).join(' ');
        return `${title} ${prompt} { ${body} }`;
      }

      return `${title} ${prompt} {}`;
    })
    .join('\n\n');
}

export interface ParsedImportQuestion {
  question_type: 'PG' | 'BENAR_SALAH' | 'ISIAN_SINGKAT' | 'URAIAN';
  prompt: string;
  options: string[];
  answer_key: string;
  explanation: string;
}

export function parseGiftQuestions(giftText: string): ParsedImportQuestion[] {
  const blocks = giftText
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0 && !b.startsWith('//'));

  const results: ParsedImportQuestion[] = [];
  for (const block of blocks) {
    const cleanBlock = block.replace(/^::[^:]+::\s*/, '');
    const match = cleanBlock.match(/^([\s\S]*?)\{([\s\S]*)\}$/);
    if (!match) continue;
    const prompt = match[1].replace(/\\([~=#{}:])/g, '$1').trim();
    const inner = match[2].trim();

    if (!inner) {
      results.push({
        question_type: 'URAIAN',
        prompt,
        options: [],
        answer_key: 'Dinilai manual oleh guru',
        explanation: 'Soal uraian diimpor dari format GIFT.',
      });
      continue;
    }

    if (/^(T|TRUE|F|FALSE)$/i.test(inner)) {
      const isTrue = inner.toUpperCase().startsWith('T');
      results.push({
        question_type: 'BENAR_SALAH',
        prompt,
        options: ['Benar', 'Salah'],
        answer_key: isTrue ? 'Benar' : 'Salah',
        explanation: 'Diimpor dari format GIFT.',
      });
      continue;
    }

    const tokens = inner.split(/(?=[=~])/).map((t) => t.trim()).filter(Boolean);
    const hasWrong = tokens.some((t) => t.startsWith('~'));
    if (hasWrong) {
      const options: string[] = [];
      let answerKey = '';
      for (const tok of tokens) {
        const text = tok.slice(1).split('#')[0].replace(/\\([~=#{}:])/g, '$1').trim();
        options.push(text);
        if (tok.startsWith('=')) answerKey = text;
      }
      results.push({
        question_type: 'PG',
        prompt,
        options,
        answer_key: answerKey || options[0] || '',
        explanation: 'Diimpor dari format GIFT.',
      });
    } else {
      const ans = tokens[0]?.replace(/^=/, '').split('#')[0].trim() || '';
      results.push({
        question_type: 'ISIAN_SINGKAT',
        prompt,
        options: [],
        answer_key: ans,
        explanation: 'Diimpor dari format GIFT.',
      });
    }
  }
  return results;
}
