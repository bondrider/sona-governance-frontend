/**
 * Sprint Approval Gate — ST4-APPROVAL
 *
 * Admin-only page for reviewing and approving sprint completion.
 * Shows sprint summary, task breakdown, and approval form with audit log.
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useSprintData, type Sprint } from "@/hooks/useSprintData";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft, CheckCircle2, Clock, FileCheck, Loader2,
  Lock, Shield, ShieldCheck, User, AlertTriangle
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { toast } from "sonner";

export default function SprintApproval() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { sprints } = useSprintData();
  const [notes, setNotes] = useState("");
  const [confirming, setConfirming] = useState(false);

  const sprint = useMemo(() => sprints.find(s => s.id === id), [sprints, id]);

  const { data: approvalData, isLoading: loadingApproval, refetch: refetchApproval } =
    trpc.sprintApproval.get.useQuery(
      { sprintId: id || "" },
      { enabled: !!id }
    );

  const { data: auditLog, isLoading: loadingAudit } =
    trpc.sprintApproval.auditLog.useQuery(
      { sprintId: id },
      { enabled: !!id }
    );

  const approveMutation = trpc.sprintApproval.approve.useMutation({
    onSuccess: () => {
      toast.success(`Sprint ${id} approved successfully!`);
      setConfirming(false);
      setNotes("");
      refetchApproval();
    },
    onError: (error) => {
      toast.error(`Approval failed: ${error.message}`);
      setConfirming(false);
    },
  });

  const handleApprove = () => {
    if (!sprint || !id) return;
    const completedTasks = sprint.tasks.filter(t => t.status === "completed").length;
    approveMutation.mutate({
      sprintId: id,
      notes: notes || undefined,
      sprintState: {
        status: sprint.status,
        progress: sprint.progress,
        totalTasks: sprint.tasks.length,
        completedTasks,
      },
    });
  };

  if (!sprint) {
    return (
      <div className="container py-8 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sprint Not Found</h1>
        <p className="text-muted-foreground mb-4">Sprint "{id}" does not exist in the roadmap.</p>
        <Link href="/">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to Roadmap
          </Button>
        </Link>
      </div>
    );
  }

  const completedTasks = sprint.tasks.filter(t => t.status === "completed").length;
  const inProgressTasks = sprint.tasks.filter(t => t.status === "in-progress").length;
  const blockedTasks = sprint.tasks.filter(t => t.status === "blocked").length;
  const pendingTasks = sprint.tasks.filter(t => t.status === "pending").length;
  const isAlreadyApproved = approvalData?.approved === true;

  return (
    <div className="container py-6 space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/sprint/${id}`}>
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Sprint Detail
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-display font-bold flex items-center gap-3">
            <Shield className="w-6 h-6 text-primary" />
            Sprint Approval Gate
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and approve sprint completion for <span className="text-primary font-mono">{id}</span>
          </p>
        </div>
        {isAlreadyApproved && (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30 gap-1">
            <ShieldCheck className="w-3 h-3" /> Approved
          </Badge>
        )}
      </div>

      {/* Sprint Summary Card */}
      <Card className="bg-card/50 border-white/10">
        <CardHeader>
          <CardTitle className="text-lg">{sprint.name}</CardTitle>
          <CardDescription>{sprint.focus}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-mono font-bold text-primary">{sprint.progress}%</div>
              <div className="text-xs text-muted-foreground uppercase">Progress</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-mono font-bold text-green-400">{completedTasks}</div>
              <div className="text-xs text-muted-foreground uppercase">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-mono font-bold text-amber-400">{inProgressTasks}</div>
              <div className="text-xs text-muted-foreground uppercase">In Progress</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-mono font-bold text-red-400">{blockedTasks + pendingTasks}</div>
              <div className="text-xs text-muted-foreground uppercase">Remaining</div>
            </div>
          </div>

          {/* Task Breakdown */}
          <div className="mt-6 space-y-2">
            <h3 className="text-sm font-medium text-foreground">Task Breakdown</h3>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {sprint.tasks.map(task => (
                <div key={task.id} className="flex items-center gap-3 text-sm py-1.5 px-2 rounded hover:bg-white/5">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${
                    task.status === 'completed' ? 'bg-green-400' :
                    task.status === 'in-progress' ? 'bg-amber-400' :
                    task.status === 'blocked' ? 'bg-red-400' : 'bg-white/20'
                  }`} />
                  <span className="font-mono text-xs text-muted-foreground w-16 shrink-0">{task.id}</span>
                  <span className="flex-1 truncate">{task.title}</span>
                  <Badge variant="outline" className={`text-[10px] ${
                    task.status === 'completed' ? 'border-green-500/30 text-green-400' :
                    task.status === 'in-progress' ? 'border-amber-500/30 text-amber-400' :
                    task.status === 'blocked' ? 'border-red-500/30 text-red-400' :
                    'border-white/10 text-muted-foreground'
                  }`}>
                    {task.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Horizon & Priority */}
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <Badge variant="outline" className="text-xs">
              Horizon: {sprint.horizon}
            </Badge>
            <Badge variant="outline" className="text-xs">
              Priority: {sprint.priority}
            </Badge>
            <Badge variant="outline" className="text-xs">
              Product: {sprint.productLine}
            </Badge>
            <Badge variant="outline" className="text-xs">
              Status: {sprint.status}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Approval Form */}
      {!isAlreadyApproved ? (
        <Card className="bg-card/50 border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-primary" />
              Approval Decision
            </CardTitle>
            <CardDescription>
              Review the sprint state above and provide your sign-off. This action is immutable.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isAuthenticated ? (
              <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <Lock className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-sm font-medium text-amber-400">Authentication Required</p>
                  <p className="text-xs text-muted-foreground">You must be logged in to approve sprints.</p>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Approval Notes (optional)
                  </label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes about this approval (e.g., conditions, observations, deferred items)..."
                    className="bg-background/50 border-white/10 min-h-[100px]"
                  />
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <User className="w-4 h-4 text-primary" />
                  <span className="text-sm">
                    Approving as <span className="font-bold text-primary">{user?.name || 'Unknown'}</span>
                  </span>
                </div>

                {!confirming ? (
                  <Button
                    onClick={() => setConfirming(true)}
                    className="w-full gap-2"
                    size="lg"
                  >
                    <ShieldCheck className="w-5 h-5" />
                    Approve Sprint {id}
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm text-amber-400">
                      <AlertTriangle className="w-4 h-4 inline mr-2" />
                      This action is <strong>irreversible</strong>. The approval will be permanently recorded in the audit log.
                    </div>
                    <div className="flex gap-3">
                      <Button
                        variant="ghost"
                        onClick={() => setConfirming(false)}
                        className="flex-1"
                        disabled={approveMutation.isPending}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleApprove}
                        className="flex-1 gap-2 bg-green-600 hover:bg-green-700"
                        disabled={approveMutation.isPending}
                      >
                        {approveMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Approving...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            Confirm Approval
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-green-500/5 border-green-500/20">
          <CardContent className="py-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <h3 className="font-bold text-green-400">Sprint Approved</h3>
                <p className="text-sm text-muted-foreground">
                  Approved by <span className="text-foreground">{approvalData?.approval?.approvedBy}</span>
                  {approvalData?.approval?.approvedAt && (
                    <> on {new Date(approvalData.approval.approvedAt).toLocaleString('pt-PT')}</>
                  )}
                </p>
                {approvalData?.approval?.notes && (
                  <p className="text-sm text-muted-foreground mt-1 italic">
                    "{approvalData.approval.notes}"
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audit Log */}
      <Card className="bg-card/50 border-white/10">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            Audit Log
          </CardTitle>
          <CardDescription>
            Immutable record of all approval actions for this sprint.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingAudit ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : auditLog && auditLog.length > 0 ? (
            <div className="space-y-3">
              {auditLog.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/5">
                  <ShieldCheck className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{entry.approvedBy}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(entry.approvedAt).toLocaleString('pt-PT')}
                      </span>
                    </div>
                    {entry.notes && (
                      <p className="text-xs text-muted-foreground mt-1 italic">"{entry.notes}"</p>
                    )}
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {entry.sprintProgress !== null && (
                        <Badge variant="outline" className="text-[10px]">
                          Progress: {entry.sprintProgress}%
                        </Badge>
                      )}
                      {entry.completedTasks !== null && entry.totalTasks !== null && (
                        <Badge variant="outline" className="text-[10px]">
                          Tasks: {entry.completedTasks}/{entry.totalTasks}
                        </Badge>
                      )}
                      {entry.sprintStatus && (
                        <Badge variant="outline" className="text-[10px]">
                          Status: {entry.sprintStatus}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No audit entries yet. Approve the sprint to create the first record.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
