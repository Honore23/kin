import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/lib/api';

type AdminQueue = 'payments' | 'selfies' | 'posts' | 'reports' | 'appeals';

type QueueItem = {
  id: string;
  userId?: string;
  authorId?: string;
  authorName?: string | null;
  fullName?: string | null;
  phoneNumber?: string | null;
  productType?: string;
  amountRwf?: number;
  metadata?: Record<string, unknown> | null;
  selfieUrl?: string;
  profilePhotoUrls?: string[];
  reportedName?: string | null;
  reportedId?: string | null;
  postText?: string | null;
  text?: string | null;
  photoUrls?: string[];
  reason?: string;
  details?: string | null;
  explanation?: string;
  createdAt?: string;
};

const QUEUE_PATHS: Record<AdminQueue, string> = {
  payments: '/api/admin/payments/pending',
  selfies: '/api/admin/selfie-verifications',
  posts: '/api/admin/posts/pending',
  reports: '/api/admin/reports',
  appeals: '/api/admin/account-appeals',
};

export function AdminDashboard({ token }: { token: string | null }) {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<AdminQueue>('payments');
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch(QUEUE_PATHS[queue], {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`Queue request failed (${response.status})`);
      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (loadError) {
      console.error('Failed to load admin review queue', loadError);
      setError(t('admin.loadFailed'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [queue, t, token]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function review(item: QueueItem, endpoint: string, body: Record<string, unknown>) {
    if (!token || workingId) return;
    setWorkingId(item.id);
    setError(null);
    try {
      const response = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`Review request failed (${response.status})`);
      await loadQueue();
    } catch (reviewError) {
      console.error('Failed to review admin queue item', reviewError);
      setError(t('admin.reviewFailed'));
    } finally {
      setWorkingId(null);
    }
  }

  async function approvePayment(item: QueueItem) {
    const momoTransactionId = window.prompt(t('admin.transactionPrompt'));
    if (!momoTransactionId?.trim()) return;
    await review(item, `/api/admin/payments/${item.id}/approve`, { momoTransactionId: momoTransactionId.trim() });
  }

  const tabs: { key: AdminQueue; label: string }[] = [
    { key: 'payments', label: t('admin.payments') },
    { key: 'selfies', label: t('admin.selfies') },
    { key: 'posts', label: t('admin.posts') },
    { key: 'reports', label: t('admin.reports') },
    { key: 'appeals', label: t('admin.appeals') },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 pb-20">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#F0EDE6]">{t('admin.title')}</h2>
          <button type="button" onClick={() => void loadQueue()} className="rounded-xl border border-[#30363D] px-3 py-2 text-sm text-[#F0EDE6]">
            {t('admin.refresh')}
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setQueue(tab.key)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold ${
                queue === tab.key ? 'border-[#C9A84C] bg-[#C9A84C] text-[#0D1117]' : 'border-[#30363D] text-[#A8A49E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="rounded-xl border border-[#FF6B6B]/40 bg-[#FF6B6B]/10 p-3 text-sm text-[#FF8A8A]">{error}</p>}
        {loading ? (
          <div className="py-12 text-center text-sm text-[#A8A49E]">{t('admin.loading')}</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#A8A49E]">{t('admin.empty')}</div>
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <article key={item.id} className="rounded-2xl border border-[#30363D] bg-[#161B22] p-4">
                {queue === 'payments' && (
                  <>
                    <h3 className="font-bold text-[#F0EDE6]">{item.fullName || item.userId}</h3>
                    <p className="mt-1 text-sm text-[#A8A49E]">{item.phoneNumber} · {item.productType} · {item.amountRwf} RWF</p>
                    {item.metadata && <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-[#8B949E]">{JSON.stringify(item.metadata, null, 2)}</pre>}
                    <div className="mt-3 flex gap-2">
                      <button type="button" disabled={workingId === item.id} onClick={() => void approvePayment(item)} className="rounded-xl bg-[#238636] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.approve')}</button>
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/payments/${item.id}/reject`, {})} className="rounded-xl bg-[#30363D] px-3 py-2 text-xs font-bold text-[#F0EDE6] disabled:opacity-50">{t('admin.reject')}</button>
                    </div>
                  </>
                )}
                {queue === 'selfies' && (
                  <>
                    <h3 className="font-bold text-[#F0EDE6]">{item.fullName || item.userId}</h3>
                    {item.selfieUrl && <img src={item.selfieUrl} alt={t('admin.selfieAlt')} className="mt-3 max-h-96 rounded-xl object-contain" />}
                    {item.profilePhotoUrls?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.profilePhotoUrls.map((url) => <img key={url} src={url} alt={t('admin.profilePhotoAlt')} className="h-24 w-24 rounded-xl object-cover" />)}
                      </div>
                    ) : null}
                    <div className="mt-3 flex gap-2">
                      <button type="button" disabled={workingId === item.userId} onClick={() => void review(item, `/api/admin/selfie-verifications/${item.userId}/review`, { decision: 'approve' })} className="rounded-xl bg-[#238636] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.approve')}</button>
                      <button type="button" disabled={workingId === item.userId} onClick={() => void review(item, `/api/admin/selfie-verifications/${item.userId}/review`, { decision: 'reject' })} className="rounded-xl bg-[#30363D] px-3 py-2 text-xs font-bold text-[#F0EDE6] disabled:opacity-50">{t('admin.reject')}</button>
                    </div>
                  </>
                )}
                {queue === 'reports' && (
                  <>
                    <h3 className="font-bold text-[#F0EDE6]">{item.reportedName || item.reportedId} · {item.reason}</h3>
                    {item.postText && <p className="mt-2 text-sm text-[#A8A49E]">{item.postText}</p>}
                    {item.details && <p className="mt-1 text-sm text-[#A8A49E]">{item.details}</p>}
                    {item.photoUrls?.length ? <div className="mt-3 flex flex-wrap gap-2">{item.photoUrls.map((url) => <img key={url} src={url} alt={t('admin.reportPhotoAlt')} className="max-h-64 rounded-xl object-contain" />)}</div> : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/reports/${item.id}/review`, { decision: 'confirm' })} className="rounded-xl bg-[#238636] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.confirmAndHide')}</button>
                      {item.reportedId && <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/reports/${item.id}/review`, { decision: 'confirm', banAccount: true })} className="rounded-xl bg-[#B42318] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.confirmAndBan')}</button>}
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/reports/${item.id}/review`, { decision: 'dismiss' })} className="rounded-xl bg-[#30363D] px-3 py-2 text-xs font-bold text-[#F0EDE6] disabled:opacity-50">{t('admin.dismiss')}</button>
                    </div>
                  </>
                )}
                {queue === 'posts' && (
                  <>
                    <h3 className="font-bold text-[#F0EDE6]">{item.authorName || item.authorId}</h3>
                    {item.text && <p className="mt-2 whitespace-pre-wrap text-sm text-[#A8A49E]">{item.text}</p>}
                    {item.photoUrls?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.photoUrls.map((url) => <img key={url} src={url} alt={t('admin.postPhotoAlt')} className="max-h-64 rounded-xl object-contain" />)}
                      </div>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/posts/${item.id}/review`, { decision: 'approve' })} className="rounded-xl bg-[#238636] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.approvePost')}</button>
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/posts/${item.id}/review`, { decision: 'reject' })} className="rounded-xl bg-[#30363D] px-3 py-2 text-xs font-bold text-[#F0EDE6] disabled:opacity-50">{t('admin.rejectPost')}</button>
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/posts/${item.id}/review`, { decision: 'reject', banAccount: true })} className="rounded-xl bg-[#B42318] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.rejectAndBan')}</button>
                    </div>
                  </>
                )}
                {queue === 'appeals' && (
                  <>
                    <h3 className="font-bold text-[#F0EDE6]">{item.fullName || item.userId}</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[#A8A49E]">{item.explanation}</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/account-appeals/${item.id}/review`, { decision: 'reinstate' })} className="rounded-xl bg-[#238636] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{t('admin.reinstate')}</button>
                      <button type="button" disabled={workingId === item.id} onClick={() => void review(item, `/api/admin/account-appeals/${item.id}/review`, { decision: 'uphold' })} className="rounded-xl bg-[#30363D] px-3 py-2 text-xs font-bold text-[#F0EDE6] disabled:opacity-50">{t('admin.uphold')}</button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
