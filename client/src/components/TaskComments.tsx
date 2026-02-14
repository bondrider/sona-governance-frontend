import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { MessageSquare, Send, Trash2, Shield, User, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";

interface TaskCommentsProps {
  taskId: string;
  sprintId: string;
  taskTitle?: string;
}

export function TaskComments({ taskId, sprintId, taskTitle }: TaskCommentsProps) {
  const { user, isAuthenticated } = useAuth();
  const [newComment, setNewComment] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const utils = trpc.useUtils();

  const { data: comments, isLoading } = trpc.comments.getByTask.useQuery(
    { taskId, sprintId },
    { enabled: isExpanded }
  );

  const createMut = trpc.comments.create.useMutation({
    onSuccess: () => {
      setNewComment("");
      utils.comments.getByTask.invalidate({ taskId, sprintId });
      utils.comments.getCountsBySprint.invalidate({ sprintId });
      toast.success("Comment added");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMut = trpc.comments.delete.useMutation({
    onSuccess: () => {
      utils.comments.getByTask.invalidate({ taskId, sprintId });
      utils.comments.getCountsBySprint.invalidate({ sprintId });
      toast.success("Comment deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    createMut.mutate({ taskId, sprintId, content: newComment.trim() });
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };

  return (
    <div className="mt-2">
      {/* Toggle Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
      >
        <MessageSquare className="w-3.5 h-3.5" />
        <span>{isExpanded ? "Hide" : "Show"} Comments</span>
        {comments && comments.length > 0 && (
          <span className="bg-primary/20 text-primary px-1.5 py-0.5 rounded-full text-[10px] font-mono">
            {comments.length}
          </span>
        )}
      </button>

      {/* Comments Panel */}
      {isExpanded && (
        <div className="mt-2 border border-white/5 rounded-lg bg-black/20 p-3 space-y-3">
          {taskTitle && (
            <div className="text-xs text-muted-foreground border-b border-white/5 pb-2">
              Discussion: <span className="text-foreground">{taskTitle}</span>
            </div>
          )}

          {/* Comments List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          ) : comments && comments.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="group flex gap-2 p-2 rounded-md hover:bg-white/5 transition-colors"
                >
                  {/* Avatar */}
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-primary/30 to-purple-600/30 flex items-center justify-center">
                    {comment.userRole === "admin" ? (
                      <Shield className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-foreground">
                        {comment.userName}
                      </span>
                      {comment.userRole === "admin" && (
                        <span className="text-[9px] px-1 py-0.5 rounded bg-primary/20 text-primary font-mono uppercase">
                          admin
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>
                  </div>

                  {/* Delete Button (only for author or admin) */}
                  {user && (user.id === comment.userId || user.role === "admin") && (
                    <button
                      onClick={() => deleteMut.mutate({ commentId: comment.id })}
                      className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-1 text-muted-foreground hover:text-red-400 transition-all"
                      title="Delete comment"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-3 italic">
              No comments yet. Be the first to discuss this task.
            </p>
          )}

          {/* New Comment Form */}
          {isAuthenticated ? (
            <form onSubmit={handleSubmit} className="flex gap-2 pt-2 border-t border-white/5">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                maxLength={2000}
                className="flex-1 bg-white/5 border border-white/10 rounded-md px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!newComment.trim() || createMut.isPending}
                className="h-7 px-2"
              >
                {createMut.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </Button>
            </form>
          ) : (
            <div className="text-center pt-2 border-t border-white/5">
              <a
                href={getLoginUrl()}
                className="text-xs text-primary hover:underline"
              >
                Sign in to comment
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Comment count badge — shows the number of comments on a task.
 * Lightweight component for use in task lists.
 */
export function CommentCountBadge({ taskId, sprintId }: { taskId: string; sprintId: string }) {
  const { data: counts } = trpc.comments.getCountsBySprint.useQuery(
    { sprintId },
    { staleTime: 30000 }
  );

  const count = counts?.find((c) => c.taskId === taskId)?.count ?? 0;
  if (count === 0) return null;

  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
      <MessageSquare className="w-3 h-3" />
      {count}
    </span>
  );
}
