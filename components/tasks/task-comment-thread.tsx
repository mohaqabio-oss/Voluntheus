"use client";

import React, { useState } from "react";
import { MessageSquare, Reply, Send, CornerDownRight, Clock, User, AlertCircle } from "lucide-react";
import { addTaskComment } from "@/lib/actions/comments";

interface CommentAuthor {
  id: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
  globalRole: string;
}

export interface CommentItem {
  id: string;
  content: string;
  createdAt: Date | string;
  author: CommentAuthor;
  replies?: CommentItem[];
}

interface TaskCommentThreadProps {
  taskId: string;
  comments: CommentItem[];
  currentUserId?: string;
  onCommentAdded?: () => void;
}

export function TaskCommentThread({
  taskId,
  comments,
  currentUserId,
  onCommentAdded,
}: TaskCommentThreadProps) {
  const [content, setContent] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyAuthorName, setReplyAuthorName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    if (!currentUserId) {
      setError("Please sign in or select a user context to post a comment.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await addTaskComment({
      taskId,
      authorId: currentUserId,
      content: content.trim(),
      parentId: replyToId,
    });

    setLoading(false);

    if (res.success) {
      setContent("");
      setReplyToId(null);
      setReplyAuthorName(null);
      if (onCommentAdded) onCommentAdded();
    } else {
      setError(res.error || "Failed to post comment");
    }
  };

  const startReply = (commentId: string, authorName: string) => {
    setReplyToId(commentId);
    setReplyAuthorName(authorName);
  };

  const cancelReply = () => {
    setReplyToId(null);
    setReplyAuthorName(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <h3 className="text-base font-bold text-brand-navy flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-brand-orange" />
          <span>Task Discussion & Context</span>
        </h3>
        <span className="text-xs text-brand-muted font-mono">
          {comments.reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0)} Messages
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {comments.length === 0 && (
        <div className="text-center py-8 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          <MessageSquare className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          <p className="text-xs font-semibold text-brand-dark">No comments yet</p>
          <p className="text-[11px] text-brand-muted mt-0.5">
            Ask questions, clarify guidelines, or log status updates right here.
          </p>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="space-y-3">
            {/* Top-Level Comment */}
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-navy text-white text-xs font-bold">
                {(comment.author.name || comment.author.email).substring(0, 2).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-brand-dark">
                      {comment.author.name || comment.author.email}
                    </span>
                    {comment.author.globalRole === "MASTER_ADMIN" && (
                      <span className="text-[9px] bg-brand-orange text-white px-1.5 py-0.2 rounded font-semibold">
                        Master Admin
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {comment.content}
                </p>

                <button
                  onClick={() => startReply(comment.id, comment.author.name || comment.author.email)}
                  className="mt-2 text-[11px] text-brand-orange hover:text-brand-orange-hover font-medium flex items-center gap-1 transition-colors"
                >
                  <Reply className="h-3 w-3" />
                  <span>Reply</span>
                </button>
              </div>
            </div>

            {/* Nested Threaded Replies */}
            {comment.replies && comment.replies.length > 0 && (
              <div className="ml-8 space-y-2.5 pl-3 border-l-2 border-slate-200">
                {comment.replies.map((reply) => (
                  <div
                    key={reply.id}
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-white border border-slate-200 text-xs shadow-2xs"
                  >
                    <CornerDownRight className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-brand-dark text-[11px]">
                          {reply.author.name || reply.author.email}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(reply.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {reply.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Comment Input Box */}
      <form onSubmit={handleSubmit} className="pt-4 border-t border-slate-100 space-y-3">
        {replyToId && (
          <div className="flex items-center justify-between p-2 rounded-lg bg-orange-50 border border-orange-200 text-xs text-brand-orange font-medium">
            <span>Replying to {replyAuthorName}</span>
            <button
              type="button"
              onClick={cancelReply}
              className="text-[11px] hover:underline"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="relative">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            placeholder={replyToId ? "Write a direct threaded reply..." : "Write a message or update on this task..."}
            className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
            required
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:bg-brand-navy-light transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5 text-brand-orange" />
            <span>{loading ? "Posting..." : replyToId ? "Post Reply" : "Post Comment"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
