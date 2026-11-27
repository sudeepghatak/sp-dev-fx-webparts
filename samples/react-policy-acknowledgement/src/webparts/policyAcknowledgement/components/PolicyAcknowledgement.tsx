import * as React from 'react';
import { MessageBar, MessageBarType, Pivot, PivotItem, Spinner } from '@fluentui/react';
import { IAcknowledgement, IPerson, IPolicy, IPolicyRow } from '../../../models';
import { buildSummaries, buildUserRows } from '../../../services/policyLogic';
import { IPolicyAcknowledgementProps } from './IPolicyAcknowledgementProps';
import AcknowledgeDialog from './AcknowledgeDialog';
import Dashboard from './Dashboard';
import MyPolicies from './MyPolicies';
import styles from './PolicyAcknowledgement.module.scss';

const PolicyAcknowledgement: React.FC<IPolicyAcknowledgementProps> = ({ service, currentUser, dueSoonDays, usingDemoData }) => {
  const [policies, setPolicies] = React.useState<IPolicy[]>([]);
  const [acks, setAcks] = React.useState<IAcknowledgement[]>([]);
  const [people, setPeople] = React.useState<IPerson[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | undefined>();
  const [dashboardError, setDashboardError] = React.useState<string | undefined>();
  const [selected, setSelected] = React.useState<IPolicy | undefined>();
  const [tab, setTab] = React.useState('mine');

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([service.getPolicies(), service.getAcknowledgements()])
      .then(([p, a]) => {
        if (!cancelled) {
          setPolicies(p);
          setAcks(a);
          setError(undefined);
        }
      })
      .catch((e: Error) => !cancelled && setError(e.message))
      .then(() => !cancelled && setLoading(false))
      .catch(() => undefined);
    // The people list needs more permissions on some tenants, so a failure only hides the dashboard.
    service
      .getPeople()
      .then((p) => !cancelled && setPeople(p))
      .catch((e: Error) => !cancelled && setDashboardError(e.message));
    return () => {
      cancelled = true;
    };
  }, [service]);

  const rows = React.useMemo(
    () => buildUserRows(policies, acks, currentUser.email, new Date(), dueSoonDays),
    [policies, acks, currentUser.email, dueSoonDays]
  );
  const summaries = React.useMemo(
    () => buildSummaries(policies, acks, people, new Date(), dueSoonDays),
    [policies, acks, people, dueSoonDays]
  );

  const confirm = async (policy: IPolicy): Promise<void> => {
    const ack = await service.acknowledge(policy, currentUser);
    setAcks((current) => [...current, ack]);
    setSelected(undefined);
  };

  if (loading) {
    return <Spinner label="Loading policies..." />;
  }

  return (
    <section className={styles.policyAck}>
      {usingDemoData && (
        <MessageBar messageBarType={MessageBarType.info}>
          Showing demo data. Nothing is saved. Turn off demo data in the property pane to use your site&apos;s lists.
        </MessageBar>
      )}
      {error ? (
        <MessageBar messageBarType={MessageBarType.error} isMultiline>
          Policies could not be loaded. Check that the library and list named in the property pane exist and have the required columns. {error}
        </MessageBar>
      ) : (
        <Pivot selectedKey={tab} onLinkClick={(i?: PivotItem) => setTab((i?.props.itemKey as string) || 'mine')}>
          <PivotItem headerText="My policies" itemKey="mine">
            <MyPolicies rows={rows} onAcknowledge={(row: IPolicyRow) => setSelected(row.policy)} />
          </PivotItem>
          <PivotItem headerText="Compliance dashboard" itemKey="dashboard">
            {dashboardError ? (
              <MessageBar messageBarType={MessageBarType.warning} isMultiline>
                The list of people could not be read, so the dashboard is unavailable. {dashboardError}
              </MessageBar>
            ) : (
              <Dashboard summaries={summaries} acks={acks} people={people} />
            )}
          </PivotItem>
        </Pivot>
      )}
      {selected && <AcknowledgeDialog policy={selected} onDismiss={() => setSelected(undefined)} onConfirm={confirm} />}
    </section>
  );
};

export default PolicyAcknowledgement;
