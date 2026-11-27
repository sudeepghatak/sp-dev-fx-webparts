import * as React from 'react';
import { DefaultButton, PrimaryButton, ProgressIndicator } from '@fluentui/react';
import { IAcknowledgement, IPerson, IPolicySummary } from '../../../models';
import { buildCsv } from '../../../services/policyLogic';
import StatusChip, { formatDate } from './StatusChip';
import styles from './PolicyAcknowledgement.module.scss';

export interface IDashboardProps {
  summaries: IPolicySummary[];
  acks: IAcknowledgement[];
  people: IPerson[];
}

const downloadCsv = (csv: string): void => {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'policy-acknowledgements.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const Dashboard: React.FC<IDashboardProps> = ({ summaries, acks, people }) => {
  const [openId, setOpenId] = React.useState<number | undefined>();
  const totalSlots = summaries.length * people.length;
  const done = summaries.reduce((sum, s) => sum + s.acknowledgedCount, 0);
  const overall = totalSlots === 0 ? 0 : Math.round((done / totalSlots) * 100);
  const overdue = summaries.filter((s) => s.status === 'overdue').length;

  const remind = (s: IPolicySummary): string => {
    const subject = encodeURIComponent(`Reminder: please acknowledge "${s.policy.title}"`);
    const body = encodeURIComponent(`Please read and acknowledge ${s.policy.title} (version ${s.policy.version}).`);
    return `mailto:?bcc=${s.outstanding.map((p) => p.email).join(';')}&subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h2>Acknowledgement status</h2>
          <p>{people.length} people in scope</p>
        </div>
        <div className={styles.actions}>
          <PrimaryButton text="Export CSV" iconProps={{ iconName: 'Download' }} onClick={() => downloadCsv(buildCsv(summaries, acks, people))} />
        </div>
      </div>
      <div className={styles.stats}>
        <div className={styles.stat}><div className={styles.statValue}>{overall}%</div><div className={styles.statLabel}>Overall completion</div></div>
        <div className={styles.stat}><div className={styles.statValue}>{totalSlots - done}</div><div className={styles.statLabel}>Outstanding</div></div>
        <div className={styles.stat}><div className={styles.statValue}>{overdue}</div><div className={styles.statLabel}>Policies overdue</div></div>
        <div className={styles.stat}><div className={styles.statValue}>{summaries.length}</div><div className={styles.statLabel}>Policies tracked</div></div>
      </div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr><th>Policy</th><th>Version</th><th>Due</th><th>Completion</th><th>Outstanding</th><th>Status</th></tr>
          </thead>
          <tbody>
            {summaries.map((s) => (
              <React.Fragment key={s.policy.id}>
                <tr>
                  <td>{s.policy.title}</td>
                  <td>{s.policy.version}</td>
                  <td>{formatDate(s.policy.dueDate) || 'None'}</td>
                  <td style={{ minWidth: 160 }}>
                    <ProgressIndicator percentComplete={s.percent / 100} description={`${s.percent}%`} />
                  </td>
                  <td>
                    {s.outstanding.length === 0 ? (
                      0
                    ) : (
                      <DefaultButton
                        text={String(s.outstanding.length)}
                        aria-expanded={openId === s.policy.id}
                        aria-label={`Show ${s.outstanding.length} people who have not acknowledged ${s.policy.title}`}
                        onClick={() => setOpenId(openId === s.policy.id ? undefined : s.policy.id)}
                      />
                    )}
                  </td>
                  <td><StatusChip status={s.status} label={s.status === 'acknowledged' ? 'Complete' : undefined} /></td>
                </tr>
                {openId === s.policy.id && (
                  <tr>
                    <td colSpan={6}>
                      <strong>Not yet acknowledged:</strong> {s.outstanding.map((p) => p.name).join(', ')}{' '}
                      <DefaultButton text="Email reminder" href={remind(s)} iconProps={{ iconName: 'Mail' }} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;
