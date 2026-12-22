import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module for the Mac agent
import { buildPrompt, checkKey, entriesToProcess, filledRows, latestRows, missingExamples, parseClaudeOutput, shouldRun } from '../mac/lib.mjs';
import { checkKey as appCheckKey, needsAgent } from '../src/lib/words';

const at = (h: number, m = 0) => new Date(2026, 10, 25, h, m).getTime();

describe('mac example agent', () => {
  it('runs on a new app request, else once a day from noon', () => {
    expect(shouldRun({}, { requestedAt: 5 }, at(9))).toBe('request');
    expect(shouldRun({ lastRequestHandled: 5 }, { requestedAt: 5 }, at(9))).toBe(null);
    expect(shouldRun({ lastRequestHandled: 5 }, { requestedAt: 5 }, at(12, 3))).toBe('daily');
    expect(shouldRun({ lastDailyDate: '2026-11-25' }, {}, at(15))).toBe(null);
    expect(shouldRun({ lastDailyDate: '2026-11-24' }, {}, at(23))).toBe('daily');
  });

  it('finds live entries without an example, using the latest version of each row', () => {
    const rows = latestRows([
      { kind: 'entry', id: 'a', data: { id: 'a', word: 'agenda', example: '', createdAt: 2 } },
      { kind: 'entry', id: 'b', data: { id: 'b', word: 'bid', example: 'We won the bid.', createdAt: 1 } },
      { kind: 'entry', id: 'c', data: { id: 'c', word: 'cater', example: '', createdAt: 1 } },
      { kind: 'entry', id: 'c', data: null }, // deleted later
      { kind: 'card', id: 'a', data: {} },
    ]);
    expect(missingExamples(rows).map((e: { id: string }) => e.id)).toEqual(['a']);
  });

  it('builds a prompt that carries the learner meaning', () => {
    const p = buildPrompt([{ id: 'u:1', word: 'commission', pos: 'n.', meaning: '수수료' }]);
    expect(p).toContain('"commission"');
    expect(p).toContain('수수료');
  });

  it('reads structured output and falls back to fenced JSON in result', () => {
    const items = [{ id: 'u:1', example: 'x', exampleKo: 'y' }];
    expect(parseClaudeOutput(JSON.stringify({ structured_output: { items } }))).toEqual(items);
    expect(parseClaudeOutput(JSON.stringify({ result: '```json\n' + JSON.stringify({ items }) + '\n```' }))).toEqual(items);
    expect(() => parseClaudeOutput(JSON.stringify({ is_error: true, result: 'not logged in' }))).toThrow('not logged in');
  });

  it('keeps only well-formed answers for ids it asked about', () => {
    const batch = [{ id: 'a', word: 'agenda', meaning: '안건', example: '' }, { id: 'b', word: 'bid', meaning: '입찰', example: '' }];
    const rows = filledRows(batch, [
      { id: 'a', example: 'The agenda is ready.', exampleKo: '안건이 준비됐다.', pos: 'n.', wordFix: '', meaningFix: '' },
      { id: 'b', example: '', exampleKo: '빈 예문', pos: 'n.', wordFix: '', meaningFix: '' },
      { id: 'zzz', example: 'x', exampleKo: 'y', pos: 'n.', wordFix: '', meaningFix: '' },
      { id: 'a', example: 'dup', exampleKo: 'dup', pos: 'n.', wordFix: '', meaningFix: '' },
    ], 99);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: 'entry', id: 'a', updated_at: 99, data: { example: 'The agenda is ready.', pos: 'n.', checkedFor: 'agenda|안건', updatedAt: 99, meaning: '안건' } });
    expect(rows[0].data.check).toBeUndefined();
  });

  it('fills part of speech, keeps the learner example and word, and stores spelling suggestions', () => {
    const e = { id: 'r', word: 'recieve', meaning: '받다', pos: '', example: 'We recieve orders daily.', exampleKo: '주문을 받는다.' };
    const [row] = filledRows([e], [{ id: 'r', example: 'other', exampleKo: 'other', pos: 'v.', wordFix: 'receive', meaningFix: '' }], 5);
    expect(row.data).toMatchObject({ word: 'recieve', pos: 'v.', example: 'We recieve orders daily.', check: { word: 'receive' }, checkedFor: 'recieve|받다' });
    const [m] = filledRows([{ id: 'm', word: 'fee', meaning: '수수로', pos: 'n.', example: '' }],
      [{ id: 'm', example: 'The fee is low.', exampleKo: '수수료가 낮다.', pos: 'adj.', wordFix: 'Fee', meaningFix: '수수료' }], 5);
    expect(m.data.pos).toBe('n.'); // learner's choice wins
    expect(m.data.check).toEqual({ meaning: '수수료' }); // case-only word change ignored
    const [sp] = filledRows([{ id: 's', word: 'qualified', meaning: '자격있는', pos: 'adj.', example: 'x', exampleKo: 'y' }],
      [{ id: 's', example: '', exampleKo: '', pos: 'adj.', wordFix: '', meaningFix: '자격 있는' }], 5);
    expect(sp.data.check).toBeUndefined(); // spacing only
  });

  it('adds a collocation and keeps an earlier dismissed spelling decision', () => {
    const e = { id: 'a', word: 'adress', meaning: '해결하다', pos: 'v.', example: 'x', exampleKo: 'y', checkedFor: 'adress|해결하다' };
    const [row] = filledRows([e], [{ id: 'a', example: 'z', exampleKo: 'z', pos: 'v.', wordFix: 'address', meaningFix: '', collocation: 'address a problem', collocationKo: '문제를 해결하다' }], 7);
    expect(row.data).toMatchObject({ collocation: 'address a problem', collocationKo: '문제를 해결하다', example: 'x' });
    expect(row.data.check).toBeUndefined(); // learner already chose to keep "adress"
    expect(entriesToProcess(latestRows([{ kind: 'entry', id: 'a', data: e }])).length).toBe(1);
    expect(entriesToProcess(latestRows([{ kind: 'entry', id: 'a', data: row.data }])).length).toBe(0);
    const edited = { ...row.data, meaning: '연설하다' };
    const [again] = filledRows([edited], [{ id: 'a', example: '', exampleKo: '', pos: 'v.', wordFix: '', meaningFix: '', collocation: 'address the audience', collocationKo: '청중에게 연설하다' }], 8);
    expect(again.data.collocation).toBe('address the audience');
  });

  it('picks words without example, part of speech or a current spelling check', () => {
    const ok = { id: 'ok', word: 'bid', meaning: '입찰', pos: 'n.', example: 'x', collocation: 'submit a bid', collocationV: 2, related: [], relatedV: 1, checkedFor: 'bid|입찰', createdAt: 1 };
    const rows = latestRows([
      { kind: 'entry', id: 'ok', data: ok },
      { kind: 'entry', id: 'nopos', data: { ...ok, id: 'nopos', pos: '', createdAt: 2 } },
      { kind: 'entry', id: 'edited', data: { ...ok, id: 'edited', meaning: '입찰하다', createdAt: 3 } },
      { kind: 'entry', id: 'noex', data: { ...ok, id: 'noex', example: '', createdAt: 4 } },
    ]);
    expect(entriesToProcess(rows).map((e: { id: string }) => e.id)).toEqual(['nopos', 'edited', 'noex']);
    expect(needsAgent(ok)).toBe(false);
    expect(needsAgent({ ...ok, meaning: '입찰하다' })).toBe(true);
    expect(appCheckKey(ok)).toBe(checkKey(ok));
    expect(needsAgent({ ...ok, collocationV: 1 })).toBe(true); // old-style pair gets remade
    expect(needsAgent({ ...ok, relatedV: undefined })).toBe(true);
    const [r] = filledRows([{ ...ok, example: 'x' }], [{ id: 'ok', example: '', exampleKo: '', pos: 'n.', wordFix: '', meaningFix: '', collocation: 'c', collocationKo: 'k',
      related: [{ word: 'bidder', pos: 'n.', meaning: '입찰자', kind: 'form' }, { word: 'Bid', pos: 'v.', meaning: '자기 자신', kind: 'form' }, { word: 'offer', pos: 'n.', meaning: '제안', kind: 'synonym' }] }], 9);
    expect(r.data.related).toEqual([]); // already made with this version: kept
    const [r2] = filledRows([{ ...ok, relatedV: 0 }], [{ id: 'ok', example: '', exampleKo: '', pos: 'n.', wordFix: '', meaningFix: '', collocation: 'c', collocationKo: 'k',
      related: [{ word: 'bidder', pos: 'n.', meaning: '입찰자', kind: 'form' }, { word: 'Bid', pos: 'v.', meaning: '자기 자신', kind: 'form' }, { word: 'offer', pos: 'n.', meaning: '제안', kind: 'synonym' }] }], 9);
    expect(r2.data.related.map((x: { word: string }) => x.word)).toEqual(['bidder', 'offer']);
    expect(r2.data.relatedV).toBe(1);
  });
});

describe('mac agent split', () => {
  it('splits like the app, with the same ids', async () => {
    // @ts-expect-error plain JS module
    const lib = await import('../mac/lib.mjs');
    const app = await import('../src/lib/words');
    const e = { id: 'u:1', word: 'associate', pos: 'n. / v.', meaning: '동료, 연관 짓다', example: 'x', exampleKo: 'y', collocation: 'c', checkedFor: 'k', check: { meaning: 'z' }, createdAt: 10, updatedAt: 20 };
    const strip = (l: Record<string, unknown>[]) => l.map((x) => JSON.parse(JSON.stringify(x)));
    expect(strip(lib.splitEntries([e]))).toEqual(strip(app.splitEntries([e])));
  });
});

describe('card drafts from a lecture PDF', () => {
  const file = {
    subject: '통신', chapter: 'Ch1', lecture: 1,
    cards: [
      { key: 'signal', type: 'concept', prompt: '신호란?', answer: '정보를 전달하는 파형.' },
      { key: 'euler', type: 'formula', prompt: '오일러 공식', tex: 'e^{jx} = [[\\cos x]] + j\\sin x', answer: '도는 화살표' },
    ],
  };
  const load = async () => {
    // @ts-expect-error plain JS module
    return (await import('../mac/lib.mjs')).draftRows as (f: unknown, rows: unknown[], now: number) => { rows: { id: string; kind: string; data: Record<string, unknown> }[]; errors: string[] };
  };

  it('makes note rows that wait in 검토함', async () => {
    const { rows, errors } = (await load())(file, [], 1000);
    expect(errors).toEqual([]);
    expect(rows.map((r) => [r.kind, r.id, r.data.draft])).toEqual([['note', 'n:통신-1-signal', true], ['note', 'n:통신-1-euler', true]]);
  });

  it('leaves kept and thrown-away cards alone, and updates ones still waiting', async () => {
    const draftRows = await load();
    const kept = { kind: 'note', id: 'n:통신-1-signal', data: { id: 'n:통신-1-signal' } };
    const gone = { kind: 'note', id: 'n:통신-1-euler', data: null };
    expect(draftRows(file, [kept, gone], 2000).rows).toEqual([]);
    const waiting = { ...gone, data: { draft: true, createdAt: 7 } };
    const again = draftRows(file, [kept, waiting], 2000).rows;
    expect(again.map((r) => [r.id, r.data.createdAt])).toEqual([['n:통신-1-euler', 7]]);
  });

  it('skips broken cards and says why', async () => {
    const { rows, errors } = (await load())({ ...file, cards: [...file.cards, { key: 'signal', type: 'concept', prompt: 'a', answer: 'b' }, { key: 'x', type: 'formula', prompt: 'a', answer: 'b', tex: 'y = x' }] }, [], 1);
    expect(rows).toHaveLength(2);
    expect(errors).toHaveLength(2);
  });
});
