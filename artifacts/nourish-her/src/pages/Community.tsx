import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  MessageSquareHeart,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import {
  EmptyState,
  ErrorBanner,
  ModalDialog,
  SageButton,
  SectionTitle,
  StatusPill,
} from '@/components/sage-ui';
import { useI18n } from '@/lib/i18n';
import type { CommunityCategory, CommunityComment, CommunityPost } from '@/lib/types';

const CATEGORIES: Array<'all' | CommunityCategory> = [
  'all',
  'periods',
  'pcos',
  'nutrition',
  'menopause',
  'general',
];

export default function Community() {
  const { t } = useI18n();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | CommunityCategory>('all');
  const [viewFilter, setViewFilter] = useState<'feed' | 'saved' | 'mine'>('feed');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create / edit modal
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [postCategory, setPostCategory] = useState<CommunityCategory>('general');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [saving, setSaving] = useState(false);

  // Expanded comments
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [commentAnon, setCommentAnon] = useState(false);

  // Report modal
  const [reportTarget, setReportTarget] = useState<{ type: 'post' | 'comment'; id: string } | null>(null);
  const [reportReason, setReportReason] = useState<'misinformation' | 'harassment' | 'unsafe_medical_claim' | 'spam' | 'inappropriate'>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');

  const loadPosts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (viewFilter === 'saved') params.set('saved', 'true');
      if (viewFilter === 'mine') params.set('mine', 'true');
      const res = await apiFetch<{ success: boolean; posts: CommunityPost[] }>(
        `/api/community/posts?${params.toString()}`,
      );
      setPosts(res.posts);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  }, [categoryFilter, viewFilter, t]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const loadComments = async (postId: string) => {
    if (activePostId === postId) {
      setActivePostId(null);
      return;
    }
    const res = await apiFetch<{
      success: boolean;
      comments: CommunityComment[];
    }>(`/api/community/posts/${postId}`);
    setComments(res.comments);
    setActivePostId(postId);
  };

  const openCreate = () => {
    setEditingPost(null);
    setPostCategory('general');
    setPostTitle('');
    setPostBody('');
    setIsAnonymous(false);
    setPostModalOpen(true);
  };

  const openEdit = (post: CommunityPost) => {
    setEditingPost(post);
    setPostCategory(post.category);
    setPostTitle(post.title);
    setPostBody(post.body);
    setIsAnonymous(post.isAnonymous);
    setPostModalOpen(true);
  };

  const savePost = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        category: postCategory,
        title: postTitle.trim(),
        body: postBody.trim(),
        isAnonymous,
      };
      if (editingPost) {
        await apiFetch(`/api/community/posts/${editingPost.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        const res = await apiFetch<{ success: boolean; moderationNote?: string }>(
          '/api/community/posts',
          { method: 'POST', body: JSON.stringify(payload) },
        );
        if (res.moderationNote) setNotice(res.moderationNote);
      }
      setPostModalOpen(false);
      await loadPosts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const deletePost = async (id: string) => {
    if (!window.confirm(t('common.deleteConfirm'))) return;
    await apiFetch(`/api/community/posts/${id}`, { method: 'DELETE' });
    await loadPosts();
  };

  const toggleLike = async (id: string) => {
    await apiFetch(`/api/community/posts/${id}/like`, { method: 'POST' });
    await loadPosts();
  };

  const toggleSave = async (id: string) => {
    await apiFetch(`/api/community/posts/${id}/save`, { method: 'POST' });
    await loadPosts();
  };

  const sharePost = async (id: string) => {
    const url = `${window.location.origin}/community?post=${id}`;
    await navigator.clipboard?.writeText(url).catch(() => {});
    setNotice(t('com.copied'));
  };

  const submitComment = async (e: FormEvent, postId: string) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setError('');
    try {
      await apiFetch(`/api/community/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody.trim(), isAnonymous: commentAnon }),
      });
      setCommentBody('');
      const res = await apiFetch<{ success: boolean; comments: CommunityComment[] }>(
        `/api/community/posts/${postId}`,
      );
      setComments(res.comments);
      await loadPosts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    }
  };

  const deleteComment = async (commentId: string, postId: string) => {
    await apiFetch(`/api/community/comments/${commentId}`, { method: 'DELETE' });
    const res = await apiFetch<{ success: boolean; comments: CommunityComment[] }>(
      `/api/community/posts/${postId}`,
    );
    setComments(res.comments);
    await loadPosts();
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    const res = await apiFetch<{ success: boolean; message: string }>('/api/community/reports', {
      method: 'POST',
      body: JSON.stringify({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim(),
      }),
    });
    setNotice(res.message);
    setReportTarget(null);
    setReportDetails('');
  };

  return (
    <div className="page-enter space-y-6">
      <SectionTitle
        eyebrow={t('com.eyebrow')}
        title={t('com.title')}
        description={t('com.desc')}
        action={
          <SageButton onClick={openCreate}>
            <Plus size={16} /> {t('com.newPost')}
          </SageButton>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-[#C6D2BF] bg-[#E8EBDD] px-4 py-3 text-xs leading-5 text-[#35483B]">
        <ShieldCheck size={16} className="mt-0.5 shrink-0" />
        <span>{t('com.moderationNotice')}</span>
      </div>

      <ErrorBanner message={error} />
      {notice && (
        <div className="rounded-xl border border-[#D5C9B8] bg-[#F1EBE1] px-4 py-2.5 text-xs font-semibold text-[#35483B]">
          {notice}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                categoryFilter === c
                  ? 'border-[#35483B] bg-[#35483B] text-[#FAF8F1]'
                  : 'border-[#CFD6C7] bg-[#FFFFFF] text-[#5E6E61]'
              }`}
            >
              {c === 'all' ? t('common.all') : t(`com.cat.${c}`)}
            </button>
          ))}
        </div>
        <div className="flex rounded-xl bg-[#E8EBDD] p-1">
          {(['feed', 'saved', 'mine'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setViewFilter(v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewFilter === v ? 'bg-[#FFFFFF] text-[#35483B] shadow-sm' : 'text-[#5E6E61]'
              }`}
            >
              {v === 'feed' ? t('common.all') : v === 'saved' ? t('com.savedPosts') : t('com.myPosts')}
            </button>
          ))}
        </div>
      </div>

      {/* Posts Feed */}
      {posts.length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          title={t('common.noEntries')}
          description="Be the first to start a thoughtful conversation."
          action={
            <SageButton onClick={openCreate}>
              <Plus size={15} /> {t('com.newPost')}
            </SageButton>
          }
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article key={post.id} className="sage-card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="soft">{t(`com.cat.${post.category}`)}</StatusPill>
                  {post.moderationStatus === 'flagged' && (
                    <StatusPill tone="warn">Under moderation review</StatusPill>
                  )}
                  <span className="text-xs text-[#5E6E61]">
                    {post.authorDisplayName} · {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {post.isOwner && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      className="text-xs font-semibold text-[#5E6E61] hover:text-[#35483B]"
                    >
                      {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deletePost(post.id)}
                      className="text-xs font-semibold text-[#823b31] hover:underline"
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                )}
              </div>

              <h3 className="mt-3 font-display text-2xl text-[#35483B]">{post.title}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#5E6E61]">
                {post.body}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ECEFE7] pt-3">
                <button
                  type="button"
                  onClick={() => void toggleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    post.isLiked
                      ? 'bg-[#35483B] text-[#FAF8F1]'
                      : 'bg-[#FAF8F1] text-[#5E6E61] hover:bg-[#E8EBDD]'
                  }`}
                >
                  <Heart size={14} fill={post.isLiked ? 'currentColor' : 'none'} /> {post.likeCount}
                </button>
                <button
                  type="button"
                  onClick={() => void loadComments(post.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF8F1] px-3 py-1.5 text-xs font-semibold text-[#5E6E61] hover:bg-[#E8EBDD]"
                >
                  <MessageCircle size={14} /> {post.commentCount} {t('com.comments')}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleSave(post.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    post.isSaved
                      ? 'bg-[#D5C9B8] text-[#26352B]'
                      : 'bg-[#FAF8F1] text-[#5E6E61] hover:bg-[#E8EBDD]'
                  }`}
                >
                  <Bookmark size={14} fill={post.isSaved ? 'currentColor' : 'none'} />{' '}
                  {post.isSaved ? t('com.saved') : t('com.save')}
                </button>
                <button
                  type="button"
                  onClick={() => void sharePost(post.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF8F1] px-3 py-1.5 text-xs font-semibold text-[#5E6E61] hover:bg-[#E8EBDD]"
                >
                  <Share2 size={14} /> {t('com.share')}
                </button>
                {!post.isOwner && (
                  <button
                    type="button"
                    onClick={() => setReportTarget({ type: 'post', id: post.id })}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#823b31] hover:bg-[#FBF1EF]"
                  >
                    <Flag size={13} /> {t('com.report')}
                  </button>
                )}
              </div>

              {activePostId === post.id && (
                <div className="mt-4 space-y-3 rounded-xl bg-[#F4F5ED] p-4">
                  {comments.length === 0 ? (
                    <p className="text-xs text-[#5E6E61]">No comments yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="rounded-xl bg-[#FFFFFF] p-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#5E6E61]">
                          <span>
                            <strong>{c.authorDisplayName}</strong> ·{' '}
                            {new Date(c.createdAt).toLocaleString()}
                          </span>
                          {c.isOwner && (
                            <button
                              type="button"
                              onClick={() => void deleteComment(c.id, post.id)}
                              className="text-[#823b31]"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-5 text-[#35483B]">{c.body}</p>
                      </div>
                    ))
                  )}
                  <form onSubmit={(e) => void submitComment(e, post.id)} className="space-y-2">
                    <textarea
                      rows={2}
                      required
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder={t('com.addComment')}
                      className="sage-input"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs text-[#5E6E61]">
                        <input
                          type="checkbox"
                          checked={commentAnon}
                          onChange={(e) => setCommentAnon(e.target.checked)}
                          className="accent-[#35483B]"
                        />
                        {t('com.anonymous')}
                      </label>
                      <SageButton type="submit" variant="primary">
                        {t('com.postComment')}
                      </SageButton>
                    </div>
                  </form>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Post Modal */}
      <ModalDialog
        open={postModalOpen}
        title={editingPost ? t('common.edit') : t('com.newPost')}
        onClose={() => setPostModalOpen(false)}
      >
        <form onSubmit={savePost} className="space-y-4">
          <div>
            <label htmlFor="cp-cat" className="mb-1 block text-xs font-semibold">Category</label>
            <select
              id="cp-cat"
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value as CommunityCategory)}
              className="sage-input"
            >
              {(['periods', 'pcos', 'nutrition', 'menopause', 'general'] as const).map((c) => (
                <option key={c} value={c}>{t(`com.cat.${c}`)}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-title" className="mb-1 block text-xs font-semibold">{t('com.postTitle')}</label>
            <input
              id="cp-title"
              required
              minLength={3}
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              className="sage-input"
            />
          </div>
          <div>
            <label htmlFor="cp-body" className="mb-1 block text-xs font-semibold">{t('com.postBody')}</label>
            <textarea
              id="cp-body"
              required
              minLength={10}
              rows={4}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              className="sage-input"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#35483B]">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="accent-[#35483B]"
            />
            {t('com.anonymous')}
          </label>
          <div className="flex justify-end gap-2">
            <SageButton variant="outline" onClick={() => setPostModalOpen(false)}>{t('common.cancel')}</SageButton>
            <SageButton type="submit" disabled={saving}>{saving ? t('common.saving') : t('com.publish')}</SageButton>
          </div>
        </form>
      </ModalDialog>

      {/* Report Modal */}
      <ModalDialog
        open={Boolean(reportTarget)}
        title={t('com.reportTitle')}
        onClose={() => setReportTarget(null)}
      >
        <form onSubmit={submitReport} className="space-y-4">
          <div>
            <label htmlFor="rep-reason" className="mb-1 block text-xs font-semibold">Reason</label>
            <select
              id="rep-reason"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
              className="sage-input"
            >
              <option value="inappropriate">Inappropriate content</option>
              <option value="harassment">Harassment or disrespect</option>
              <option value="misinformation">Health misinformation</option>
              <option value="unsafe_medical_claim">Unsafe medical claim</option>
              <option value="spam">Spam</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder={t('common.notes')}
            className="sage-input"
          />
          <div className="flex justify-end gap-2">
            <SageButton variant="outline" onClick={() => setReportTarget(null)}>{t('common.cancel')}</SageButton>
            <SageButton type="submit" variant="danger">{t('com.submitReport')}</SageButton>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
