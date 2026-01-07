import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Bot, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  XCircle,
  MessageSquare,
  Users,
  Zap,
  Shield,
  Briefcase,
  Music,
  ChevronRight,
  RefreshCw
} from "lucide-react";

// ============================================================================
// TYPES
// ============================================================================

type TaskStatus = "PENDING" | "IN_PROGRESS" | "BLOCKED" | "COMPLETED" | "FAILED";
type IntelligenceCell = "Core" | "Engine Room" | "The Exchange" | "The Soul" | "The Shield";
type TaskPriority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

interface Agent {
  id: number;
  name: string;
  role: string;
  cell: IntelligenceCell;
  status: "ACTIVE" | "STANDBY" | "OFFLINE";
  activeTasks: number;
}

interface Task {
  id: number;
  title: string;
  description: string;
  assignedTo: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
  messages: number;
}

// ============================================================================
// MOCK DATA (Replace with tRPC calls in production)
// ============================================================================

const MOCK_AGENTS: Agent[] = [
  { id: 1, name: "Maestro", role: "Master Orchestrator", cell: "Core", status: "ACTIVE", activeTasks: 3 },
  { id: 2, name: "Prisma Architect", role: "Technical Architecture & QA", cell: "Engine Room", status: "ACTIVE", activeTasks: 2 },
  { id: 3, name: "Backend Scaler", role: "Infrastructure & DevOps", cell: "Engine Room", status: "ACTIVE", activeTasks: 1 },
  { id: 4, name: "Frontend Wizard", role: "UI/UX Development", cell: "Engine Room", status: "STANDBY", activeTasks: 0 },
  { id: 5, name: "Market Analyst", role: "Market Intelligence", cell: "The Exchange", status: "ACTIVE", activeTasks: 1 },
  { id: 6, name: "Prompt Alchemist", role: "Intention Engine", cell: "The Soul", status: "STANDBY", activeTasks: 0 },
  { id: 7, name: "Music Theory Expert", role: "Emotional Mapping", cell: "The Soul", status: "STANDBY", activeTasks: 0 },
  { id: 8, name: "Security Guardian", role: "Security & Compliance", cell: "The Shield", status: "STANDBY", activeTasks: 0 },
];

const MOCK_TASKS: Task[] = [
  {
    id: 1,
    title: "Test Suite Recovery",
    description: "Fix 165 failing tests and implement database mocking strategy",
    assignedTo: "Prisma Architect",
    status: "IN_PROGRESS",
    priority: "CRITICAL",
    createdAt: "2026-01-08T08:00:00Z",
    updatedAt: "2026-01-08T10:30:00Z",
    messages: 5,
  },
  {
    id: 2,
    title: "CI/CD Pipeline Implementation",
    description: "Create GitHub Actions workflow with lint, typecheck, test, and build jobs",
    assignedTo: "Backend Scaler",
    status: "IN_PROGRESS",
    priority: "HIGH",
    createdAt: "2026-01-08T08:00:00Z",
    updatedAt: "2026-01-08T09:45:00Z",
    messages: 3,
  },
  {
    id: 3,
    title: "Market Reality Check",
    description: "Analyze Suno, Udio, and emerging competitors in AI music generation",
    assignedTo: "Market Analyst",
    status: "IN_PROGRESS",
    priority: "HIGH",
    createdAt: "2026-01-08T08:00:00Z",
    updatedAt: "2026-01-08T11:00:00Z",
    messages: 2,
  },
  {
    id: 4,
    title: "Architecture Assessment",
    description: "Produce comprehensive ARCHITECTURE_ASSESSMENT.md document",
    assignedTo: "Prisma Architect",
    status: "PENDING",
    priority: "MEDIUM",
    createdAt: "2026-01-08T08:00:00Z",
    updatedAt: "2026-01-08T08:00:00Z",
    messages: 0,
  },
];

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

const getCellIcon = (cell: IntelligenceCell) => {
  switch (cell) {
    case "Core": return <Zap className="h-4 w-4" />;
    case "Engine Room": return <Bot className="h-4 w-4" />;
    case "The Exchange": return <Briefcase className="h-4 w-4" />;
    case "The Soul": return <Music className="h-4 w-4" />;
    case "The Shield": return <Shield className="h-4 w-4" />;
  }
};

const getCellColor = (cell: IntelligenceCell) => {
  switch (cell) {
    case "Core": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
    case "Engine Room": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
    case "The Exchange": return "bg-green-500/20 text-green-400 border-green-500/30";
    case "The Soul": return "bg-purple-500/20 text-purple-400 border-purple-500/30";
    case "The Shield": return "bg-red-500/20 text-red-400 border-red-500/30";
  }
};

const getStatusIcon = (status: TaskStatus) => {
  switch (status) {
    case "PENDING": return <Clock className="h-4 w-4 text-gray-400" />;
    case "IN_PROGRESS": return <RefreshCw className="h-4 w-4 text-[#00E5FF] animate-spin" />;
    case "BLOCKED": return <AlertCircle className="h-4 w-4 text-orange-400" />;
    case "COMPLETED": return <CheckCircle2 className="h-4 w-4 text-green-400" />;
    case "FAILED": return <XCircle className="h-4 w-4 text-red-400" />;
  }
};

const getStatusBadge = (status: TaskStatus) => {
  const styles: Record<TaskStatus, string> = {
    PENDING: "bg-gray-500/20 text-gray-400 border-gray-500/30",
    IN_PROGRESS: "bg-[#00E5FF]/20 text-[#00E5FF] border-[#00E5FF]/30",
    BLOCKED: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    COMPLETED: "bg-green-500/20 text-green-400 border-green-500/30",
    FAILED: "bg-red-500/20 text-red-400 border-red-500/30",
  };
  return styles[status];
};

const getPriorityBadge = (priority: TaskPriority) => {
  const styles: Record<TaskPriority, string> = {
    CRITICAL: "bg-red-500/20 text-red-400 border-red-500/30",
    HIGH: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    MEDIUM: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    LOW: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  };
  return styles[priority];
};

const AgentCard = ({ agent }: { agent: Agent }) => (
  <Card className="bg-[#0a0a0a] border-white/10 rounded-none hover:border-[#00E5FF]/30 transition-colors cursor-pointer">
    <CardContent className="p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${getCellColor(agent.cell)}`}>
            {getCellIcon(agent.cell)}
          </div>
          <div>
            <h3 className="font-medium text-white">{agent.name}</h3>
            <p className="text-xs text-gray-500">{agent.role}</p>
          </div>
        </div>
        <Badge 
          variant="outline" 
          className={agent.status === "ACTIVE" 
            ? "bg-green-500/20 text-green-400 border-green-500/30" 
            : "bg-gray-500/20 text-gray-400 border-gray-500/30"
          }
        >
          {agent.status}
        </Badge>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-gray-500">{agent.cell}</span>
        {agent.activeTasks > 0 && (
          <span className="text-[#00E5FF]">{agent.activeTasks} active task{agent.activeTasks > 1 ? 's' : ''}</span>
        )}
      </div>
    </CardContent>
  </Card>
);

const TaskCard = ({ task }: { task: Task }) => (
  <Card className="bg-[#0a0a0a] border-white/10 rounded-none hover:border-[#00E5FF]/30 transition-colors">
    <CardContent className="p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {getStatusIcon(task.status)}
          <h3 className="font-medium text-white">{task.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={getPriorityBadge(task.priority)}>
            {task.priority}
          </Badge>
          <Badge variant="outline" className={getStatusBadge(task.status)}>
            {task.status.replace("_", " ")}
          </Badge>
        </div>
      </div>
      <p className="text-sm text-gray-400 mb-4">{task.description}</p>
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <span className="text-gray-500">
            <Bot className="h-4 w-4 inline mr-1" />
            {task.assignedTo}
          </span>
          {task.messages > 0 && (
            <span className="text-gray-500">
              <MessageSquare className="h-4 w-4 inline mr-1" />
              {task.messages}
            </span>
          )}
        </div>
        <Button variant="ghost" size="sm" className="text-[#00E5FF] hover:text-[#00E5FF]/80 hover:bg-[#00E5FF]/10 p-0">
          View Details <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </CardContent>
  </Card>
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function AgentMailbox() {
  const [selectedCell, setSelectedCell] = useState<IntelligenceCell | "all">("all");
  
  const filteredAgents = selectedCell === "all" 
    ? MOCK_AGENTS 
    : MOCK_AGENTS.filter(a => a.cell === selectedCell);

  const stats = {
    totalAgents: MOCK_AGENTS.length,
    activeAgents: MOCK_AGENTS.filter(a => a.status === "ACTIVE").length,
    totalTasks: MOCK_TASKS.length,
    inProgress: MOCK_TASKS.filter(t => t.status === "IN_PROGRESS").length,
    completed: MOCK_TASKS.filter(t => t.status === "COMPLETED").length,
    blocked: MOCK_TASKS.filter(t => t.status === "BLOCKED").length,
  };

  return (
    <div className="container mx-auto px-6 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">AGENT MAILBOX</h1>
          <p className="text-gray-400">SONA Collective command center and task orchestration.</p>
        </div>
        <Button className="bg-[#00E5FF] text-black hover:bg-[#00E5FF]/80 rounded-none">
          <RefreshCw className="h-4 w-4 mr-2" />
          Sync Mailbox
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Total Agents</CardTitle>
            <Users className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{stats.totalAgents}</div>
            <p className="text-xs text-gray-500 mt-1">{stats.activeAgents} currently active</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Active Tasks</CardTitle>
            <RefreshCw className="h-4 w-4 text-[#00E5FF]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{stats.inProgress}</div>
            <p className="text-xs text-gray-500 mt-1">of {stats.totalTasks} total tasks</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{stats.completed}</div>
            <p className="text-xs text-gray-500 mt-1">tasks finished</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Blocked</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-white">{stats.blocked}</div>
            <p className="text-xs text-gray-500 mt-1">require attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="agents" className="space-y-6">
        <TabsList className="bg-[#0a0a0a] border border-white/10 rounded-none p-1">
          <TabsTrigger 
            value="agents" 
            className="rounded-none data-[state=active]:bg-[#00E5FF] data-[state=active]:text-black"
          >
            <Users className="h-4 w-4 mr-2" />
            Agents ({MOCK_AGENTS.length})
          </TabsTrigger>
          <TabsTrigger 
            value="tasks" 
            className="rounded-none data-[state=active]:bg-[#00E5FF] data-[state=active]:text-black"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Tasks ({MOCK_TASKS.length})
          </TabsTrigger>
          <TabsTrigger 
            value="messages" 
            className="rounded-none data-[state=active]:bg-[#00E5FF] data-[state=active]:text-black"
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Messages
          </TabsTrigger>
        </TabsList>

        {/* Agents Tab */}
        <TabsContent value="agents" className="space-y-6">
          {/* Cell Filter */}
          <div className="flex flex-wrap gap-2">
            <Button 
              variant={selectedCell === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCell("all")}
              className={selectedCell === "all" 
                ? "bg-[#00E5FF] text-black hover:bg-[#00E5FF]/80 rounded-none" 
                : "border-white/10 text-gray-400 hover:text-white hover:border-white/30 rounded-none"
              }
            >
              All Cells
            </Button>
            {(["Core", "Engine Room", "The Exchange", "The Soul", "The Shield"] as IntelligenceCell[]).map(cell => (
              <Button 
                key={cell}
                variant={selectedCell === cell ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCell(cell)}
                className={selectedCell === cell 
                  ? "bg-[#00E5FF] text-black hover:bg-[#00E5FF]/80 rounded-none" 
                  : "border-white/10 text-gray-400 hover:text-white hover:border-white/30 rounded-none"
                }
              >
                {getCellIcon(cell)}
                <span className="ml-2">{cell}</span>
              </Button>
            ))}
          </div>

          {/* Agent Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredAgents.map(agent => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </div>
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks" className="space-y-4">
          {MOCK_TASKS.map(task => (
            <TaskCard key={task.id} task={task} />
          ))}
        </TabsContent>

        {/* Messages Tab */}
        <TabsContent value="messages">
          <Card className="bg-[#0a0a0a] border-white/10 rounded-none">
            <CardContent className="p-12 text-center">
              <MessageSquare className="h-12 w-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-white mb-2">Message Center Coming Soon</h3>
              <p className="text-gray-400 max-w-md mx-auto">
                Real-time communication between agents and the Maestro will be available in the next update.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
