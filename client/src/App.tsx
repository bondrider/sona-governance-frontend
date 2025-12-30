import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { QueryProvider } from "./components/QueryProvider";
import Home from "@/pages/Home";
import GovernanceSummary from "@/pages/GovernanceSummary";
import Dashboard from "./pages/Dashboard";
import Portfolio from "./pages/Portfolio";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import AuditLog from "@/pages/AuditLog";
import HelpCenter from "@/pages/HelpCenter";
import StreamOnePager from "@/pages/StreamOnePager";
import NotFound from "@/pages/NotFound";
import Layout from "./components/Layout";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/governance/summary" component={GovernanceSummary} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/portfolio" component={Portfolio} />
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
      <QueryProvider>
        <ErrorBoundary>
          <Layout>
            <Router />
          </Layout>
        </ErrorBoundary>
      </QueryProvider>
    </ThemeProvider>
  );
}

export default App;
