import * as React from 'react';
import { DefaultButton, Pivot, PivotItem, PrimaryButton, ProgressIndicator } from '@fluentui/react';
import { IPolicyRow } from '../../../models';
import { sortRows } from '../../../services/policyLogic';
import StatusChip, { formatDate } from './StatusChip';
import styles from './PolicyAcknowledgement.module.scss';

export interface IMyPoliciesProps {
  rows: IPolicyRow[];
  onAcknowledge: (row: IPolicyRow) => void;
}

type Tab = 'todo' | 'done' | 'all';

const MyPolicies: React.FC<IMyPoliciesProps> = ({ rows, onAcknowledge }) => {
  const [tab, setTab] = React.useState<Tab>('todo');
  const todo = rows.filter((r) => r.status !== 'acknowledged');
  const done = rows.filter((r) => r.status === 'acknowledged');
  const visible = sortRows(tab === 'todo' ? todo : tab === 'done' ? done : rows);
  const overdue = todo.filter((r) => r.status === 'overdue').length;

  return (
    <div>
      <div className={styles.header}>
        <div>
          <h2>My policy acknowledgements</h2>
          <p>
            {todo.length === 0
              ? 'You are up to date.'
              : `${todo.length} of ${rows.length} policies need your confirmation.`}
          </p>
        </div>
        {overdue > 0 && <StatusChip status="overdue" label={`${overdue} overdue`} />}
      </div>
      <ProgressIndicator
        percentComplete={rows.length ? done.length / rows.length : 0}
        description={`${done.length} of ${rows.length} complete`}
      />
      <Pivot selectedKey={tab} onLinkClick={(item?: PivotItem) => setTab((item?.props.itemKey as Tab) || 'todo')} headersOnly>
        <PivotItem headerText={`To do (${todo.length})`} itemKey="todo" />
        <PivotItem headerText={`Completed (${done.length})`} itemKey="done" />
        <PivotItem headerText="All policies" itemKey="all" />
      </Pivot>
      {visible.length === 0 && <div className={styles.empty}>Nothing to show here.</div>}
      {visible.map((row) => (
        <div className={styles.row} key={row.policy.id}>
          <div className={styles.fileIcon} aria-hidden="true">
            {row.policy.fileType || 'doc'}
          </div>
          <div>
            <p className={styles.rowTitle}>{row.policy.title}</p>
            <p className={styles.rowMeta}>
              Version {row.policy.version}
              {row.policy.dueDate ? ` · due ${formatDate(row.policy.dueDate)}` : ''}
              {row.previousVersionAcknowledged ? ' · updated, please acknowledge again' : ''}
              {row.acknowledgedOn ? ` · acknowledged ${formatDate(row.acknowledgedOn)}` : ''}
            </p>
          </div>
          <StatusChip status={row.status} />
          {row.status === 'acknowledged' ? (
            <DefaultButton text="View" href={row.policy.fileUrl} target="_blank" />
          ) : (
            <PrimaryButton text="Review & acknowledge" onClick={() => onAcknowledge(row)} />
          )}
        </div>
      ))}
    </div>
  );
};

export default MyPolicies;
