import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { Web3Provider } from "./components/Web3Provider";
import Home from "@/pages/Home";
import Governance from "@/pages/Governance";
import Dashboard from "./pages/Dashboard";
import Portfolio from "./pages/Portfolio";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import AuditLog from "@/pages/AuditLog";
import HelpCenter from "@/pages/HelpCenter";
import StreamOnePager from "@/pages/StreamOnePager";
import AgentMailbox from "@/pages/AgentMailbox";
import NotFound from "@/pages/NotFound";
import Layout from "./components/Layout";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/governance" component={Governance} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/portfolio" component={Portfolio} />
      <Route path="/agent-mailbox" component={AgentMailbox} />
      <Route path="/profile" component={Profile} />
      <Route path="/settings" component={Settings} />
      <Route path="/audit-log" component={AuditLog} />
      <Route path="/help" component={HelpCenter} />
      <Route path="/stream/:id/print" component={StreamOnePager} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Web3Provider>
        <ErrorBoundary>
          <Layout>
            <Router />
          </Layout>
        </ErrorBoundary>
      </Web3Provider>
    </ThemeProvider>
  );
}

export default App;
