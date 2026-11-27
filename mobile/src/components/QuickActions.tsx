import { useState } from 'react';
import { toApiError } from '@/api/client';
import { reservationApi, visitorApi } from '@/api/services';
import type { Reservation, Visitor } from '@/api/types';
import { useFeedback } from '@/context/FeedbackContext';
import { todayISO } from '@/lib/format';
import { Button } from './ui/primitives';

/**
 * Queue actions shown directly on admin list cards, so a pending item can be handled without
 * opening it. Approving is one tap (a toast confirms it); rejecting asks for the reason the
 * student will see, using the same dialog as the detail screen.
 */
function useRun(onDone: () => void) {
  const { toast } = useFeedback();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>, msg: string) => {
    setBusy(key);
    try {
      await fn();
      toast(msg);
      onDone();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

export function ReservationQuickActions({ reservation: r, onDone }: { reservation: Reservation; onDone: () => void }) {
  const { confirm } = useFeedback();
  const { busy, run } = useRun(onDone);
  if (r.status !== 'Pending') return null;
  const reject = async () => {
    const { ok, text } = await confirm({ title: 'Reject booking?', message: `Let ${r.user.name} know why.`, confirmText: 'Reject', destructive: true, input: { placeholder: 'Reason (required)', required: true } });
    if (ok) await run('reject', () => reservationApi.review(r._id, 'Rejected', text), 'Booking rejected');
  };
  return (
    <>
      <Button title="Reject" size="sm" variant="danger" onPress={reject} loading={busy === 'reject'} disabled={!!busy} full={false} style={{ flex: 1 }} />
      <Button title="Approve" icon="checkmark" size="sm" onPress={() => run('approve', () => reservationApi.review(r._id, 'Approved'), `${r.facility.name} approved for ${r.user.name}`)} loading={busy === 'approve'} disabled={!!busy} full={false} style={{ flex: 2 }} />
    </>
  );
}

/** Returns null when the visitor needs no action from the list. */
export function visitorHasQuickAction(v: Visitor) {
  return v.status === 'Pending' || v.status === 'Checked In' || (v.status === 'Approved' && v.visitDate === todayISO());
}

export function VisitorQuickActions({ visitor: v, onDone }: { visitor: Visitor; onDone: () => void }) {
  const { confirm } = useFeedback();
  const { busy, run } = useRun(onDone);
  if (v.status === 'Pending') {
    const reject = async () => {
      const { ok, text } = await confirm({ title: 'Reject visitor?', confirmText: 'Reject', destructive: true, input: { placeholder: 'Reason (shown to the requester)', required: true } });
      if (ok) await run('reject', () => visitorApi.review(v._id, 'Rejected', text), 'Visitor rejected');
    };
    return (
      <>
        <Button title="Reject" size="sm" variant="danger" onPress={reject} loading={busy === 'reject'} disabled={!!busy} full={false} style={{ flex: 1 }} />
        <Button title="Approve" icon="checkmark" size="sm" onPress={() => run('approve', () => visitorApi.review(v._id, 'Approved'), `${v.visitorName} approved`)} loading={busy === 'approve'} disabled={!!busy} full={false} style={{ flex: 2 }} />
      </>
    );
  }
  if (v.status === 'Approved' && v.visitDate === todayISO()) {
    return <Button title="Check in at gate" icon="log-in-outline" size="sm" onPress={() => run('in', () => visitorApi.checkIn(v._id), `${v.visitorName} checked in`)} loading={busy === 'in'} full={false} style={{ flex: 1 }} />;
  }
  if (v.status === 'Checked In') {
    return <Button title="Check out" icon="exit-outline" size="sm" variant="soft" onPress={() => run('out', () => visitorApi.checkOut(v._id), `${v.visitorName} checked out`)} loading={busy === 'out'} full={false} style={{ flex: 1 }} />;
  }
  return null;
}
