import { IAcknowledgement, IPerson, IPolicy, IPolicyRow, IPolicySummary, PolicyStatus } from '../models';

const DAY_MS = 24 * 60 * 60 * 1000;

const sameEmail = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** An acknowledgement only counts when it is for the current version of the policy. */
export const hasAcknowledged = (policy: IPolicy, acks: IAcknowledgement[], email: string): boolean =>
  acks.some((a) => a.policyId === policy.id && a.version === policy.version && sameEmail(a.userEmail, email));

const hasAcknowledgedOlderVersion = (policy: IPolicy, acks: IAcknowledgement[], email: string): boolean =>
  acks.some((a) => a.policyId === policy.id && a.version !== policy.version && sameEmail(a.userEmail, email));

export const getOpenStatus = (policy: IPolicy, now: Date, dueSoonDays: number): PolicyStatus => {
  if (!policy.dueDate) {
    return 'pending';
  }
  const due = new Date(policy.dueDate).getTime();
  if (due < now.getTime()) {
    return 'overdue';
  }
  return due - now.getTime() <= dueSoonDays * DAY_MS ? 'dueSoon' : 'pending';
};

export const buildUserRows = (
  policies: IPolicy[],
  acks: IAcknowledgement[],
  email: string,
  now: Date,
  dueSoonDays: number
): IPolicyRow[] =>
  policies.map((policy) => {
    const mine = acks
      .filter((a) => a.policyId === policy.id && a.version === policy.version && sameEmail(a.userEmail, email))
      .sort((a, b) => b.acknowledgedOn.localeCompare(a.acknowledgedOn))[0];
    return {
      policy,
      status: mine ? 'acknowledged' : getOpenStatus(policy, now, dueSoonDays),
      previousVersionAcknowledged: !mine && hasAcknowledgedOlderVersion(policy, acks, email),
      acknowledgedOn: mine?.acknowledgedOn
    } as IPolicyRow;
  });

const STATUS_ORDER: Record<PolicyStatus, number> = { overdue: 0, dueSoon: 1, pending: 2, acknowledged: 3 };

/** Overdue first, then due soon, then everything else; ties broken by due date. */
export const sortRows = (rows: IPolicyRow[]): IPolicyRow[] =>
  [...rows].sort((a, b) => {
    const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (byStatus !== 0) {
      return byStatus;
    }
    return (a.policy.dueDate || '9999').localeCompare(b.policy.dueDate || '9999');
  });

export const buildSummaries = (
  policies: IPolicy[],
  acks: IAcknowledgement[],
  people: IPerson[],
  now: Date,
  dueSoonDays: number
): IPolicySummary[] =>
  policies.map((policy) => {
    const outstanding = people.filter((p) => !hasAcknowledged(policy, acks, p.email));
    const acknowledgedCount = people.length - outstanding.length;
    return {
      policy,
      acknowledgedCount,
      outstanding,
      percent: people.length === 0 ? 0 : Math.round((acknowledgedCount / people.length) * 100),
      status: outstanding.length === 0 ? 'acknowledged' : getOpenStatus(policy, now, dueSoonDays)
    };
  });

const csvCell = (value: string | number): string => {
  let text = String(value);
  // Stop spreadsheet apps from running cell content as a formula.
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
};

/** One row per person per policy, so an auditor can filter by either. */
export const buildCsv = (summaries: IPolicySummary[], acks: IAcknowledgement[], people: IPerson[]): string => {
  const lines = [['Policy', 'Version', 'Due date', 'Person', 'Email', 'Status', 'Acknowledged on'].map(csvCell).join(',')];
  summaries.forEach((s) => {
    people.forEach((person) => {
      const ack = acks.find(
        (a) => a.policyId === s.policy.id && a.version === s.policy.version && sameEmail(a.userEmail, person.email)
      );
      lines.push(
        [
          s.policy.title,
          s.policy.version,
          s.policy.dueDate ? s.policy.dueDate.substring(0, 10) : '',
          person.name,
          person.email,
          ack ? 'Acknowledged' : 'Outstanding',
          ack ? ack.acknowledgedOn : ''
        ]
          .map(csvCell)
          .join(',')
      );
    });
  });
  return lines.join('\r\n');
};
