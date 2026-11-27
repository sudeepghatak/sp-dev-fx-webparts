import { IAcknowledgement, IPolicy } from '../models';
import { buildCsv, buildSummaries, buildUserRows, hasAcknowledged, sortRows } from './policyLogic';

const now = new Date('2026-11-27T00:00:00Z');
const policy = (id: number, version: string, dueDate?: string): IPolicy => ({
  id,
  title: `Policy ${id}`,
  version,
  dueDate,
  fileUrl: '/x.pdf',
  fileType: 'pdf'
});
const ack = (policyId: number, version: string, email: string): IAcknowledgement => ({
  id: 1,
  policyId,
  version,
  userEmail: email,
  userName: email,
  acknowledgedOn: '2026-11-01T00:00:00Z'
});

describe('policyLogic', () => {
  it('only counts an acknowledgement for the current version', () => {
    const acks = [ack(1, '1.0', 'a@x.com')];
    expect(hasAcknowledged(policy(1, '1.0'), acks, 'A@x.com')).toBe(true);
    expect(hasAcknowledged(policy(1, '2.0'), acks, 'a@x.com')).toBe(false);
  });

  it('flags overdue, due soon and flags re-acknowledgement', () => {
    const rows = buildUserRows(
      [policy(1, '2.0', '2026-11-20T00:00:00Z'), policy(2, '1.0', '2026-12-01T00:00:00Z'), policy(3, '1.0', '2027-02-01T00:00:00Z')],
      [ack(1, '1.0', 'a@x.com')],
      'a@x.com',
      now,
      7
    );
    expect(rows.map((r) => r.status)).toEqual(['overdue', 'dueSoon', 'pending']);
    expect(rows[0].previousVersionAcknowledged).toBe(true);
  });

  it('sorts overdue before acknowledged', () => {
    const rows = buildUserRows(
      [policy(1, '1.0'), policy(2, '1.0', '2026-11-01T00:00:00Z')],
      [ack(1, '1.0', 'a@x.com')],
      'a@x.com',
      now,
      7
    );
    expect(sortRows(rows).map((r) => r.policy.id)).toEqual([2, 1]);
  });

  it('summarises completion and escapes CSV formulas', () => {
    const people = [
      { email: 'a@x.com', name: '=Alice' },
      { email: 'b@x.com', name: 'Bob' }
    ];
    const summaries = buildSummaries([policy(1, '1.0')], [ack(1, '1.0', 'a@x.com')], people, now, 7);
    expect(summaries[0].percent).toBe(50);
    expect(summaries[0].outstanding).toEqual([people[1]]);
    expect(buildCsv(summaries, [ack(1, '1.0', 'a@x.com')], people)).toContain(`"'=Alice"`);
  });
});
