import React from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AppLayout } from "./components/AppLayout";
import Home from "./pages/Home";
import SprintDetail from "./pages/SprintDetail";
import Insights from "./pages/Insights";
import BucketList from "./pages/BucketList";
import Versions from "./pages/Versions";
import Documents from "./pages/Documents";
import ContextKeeper from "./pages/ContextKeeper";
import TechStack from "./pages/TechStack";
import PromptHistory from "./pages/PromptHistory";
import GitHub from "./pages/GitHub";
import VersionCompare from "./pages/VersionCompare";
import SprintRebalancing from "./pages/SprintRebalancing";
import ArchitectureConsolidation from "./pages/ArchitectureConsolidation";
import DependencyResolver from "./pages/DependencyResolver";
import DeploymentHistory from "./pages/DeploymentHistory";
import SprintReports from "./pages/SprintReports";
import Agents from "./pages/Agents";
import Activity from "./pages/Activity";
import ErrorLogViewer from "./pages/ErrorLogViewer";
import VersionGapAnalysis from "./pages/VersionGapAnalysis";
import CriticalPath from "./pages/CriticalPath";
import SprintApproval from "./pages/SprintApproval";
import { useErrorCapture } from "./hooks/useErrorCapture";
import { SseProvider } from "./contexts/SseContext";

function ErrorCaptureProvider({ children }: { children: React.ReactNode }) {
  useErrorCapture();
  return <>{children}</>;
}

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/sprint/:id"} component={SprintDetail} />
        <Route path={"/sprint-approval/:id"} component={SprintApproval} />
        <Route path={"/insights"} component={Insights} />
        <Route path={"/bucket-list"} component={BucketList} />
        <Route path={"/versions"} component={Versions} />
        <Route path={"/versions/compare"} component={VersionCompare} />
        <Route path={"/rebalancing"} component={SprintRebalancing} />
        <Route path={"/architecture"} component={ArchitectureConsolidation} />
        <Route path={"/architecture/dependencies"} component={DependencyResolver} />
        <Route path={"/documents"} component={Documents} />
        <Route path={"/context"} component={ContextKeeper} />
        <Route path={"/tech-stack"} component={TechStack} />
        <Route path={"/prompts/history"} component={PromptHistory} />
        <Route path={"/reports"} component={SprintReports} />
        <Route path={"/deployments"} component={DeploymentHistory} />
        <Route path={"/github"} component={GitHub} />
        <Route path={"/agents"} component={Agents} />
        <Route path={"/activity"} component={Activity} />
        <Route path={"/errors"} component={ErrorLogViewer} />
        <Route path={"/gap-analysis"} component={VersionGapAnalysis} />
        <Route path={"/critical-path"} component={CriticalPath} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <SseProvider>
            <ErrorCaptureProvider>
              <Router />
            </ErrorCaptureProvider>
          </SseProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
