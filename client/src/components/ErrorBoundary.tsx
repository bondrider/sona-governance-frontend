/**
 * ErrorBoundary — React error boundary with auto-capture to Error Log system.
 *
 * Catches React component crashes and:
 * 1. Displays a recovery UI with the error stack
 * 2. Automatically submits the error to errorLogs.submit with source="frontend-crash"
 * 3. Includes component name, page URL, user agent, and error info
 */

import { cn } from "@/lib/utils";
import { AlertTriangle, Bug, Copy, Check, RotateCcw, ArrowLeft } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: { componentStack?: string } | null;
  copied: boolean;
  submitted: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, copied: false, submitted: false };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo: { componentStack: errorInfo.componentStack || undefined } });

    // Auto-submit to error log system
    this.submitToErrorLog(error, errorInfo);
  }

  async submitToErrorLog(error: Error, errorInfo: React.ErrorInfo) {
    try {
      const errorText = `${error.name}: ${error.message}\n\nStack Trace:\n${error.stack || "No stack trace"}\n\nComponent Stack:\n${errorInfo.componentStack || "No component stack"}`;

      const response = await fetch("/api/trpc/errorLogs.submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          json: {
            source: "frontend-crash",
            errorText: errorText.substring(0, 50000),
            context: `React component crash at ${window.location.href}`,
            component: this.extractComponentName(errorInfo.componentStack),
            pageUrl: window.location.href,
            userAgent: navigator.userAgent,
            metadata: JSON.stringify({
              errorName: error.name,
              errorMessage: error.message,
              componentStack: errorInfo.componentStack?.substring(0, 2000),
            }),
            severity: "critical",
          },
        }),
      });

      if (response.ok) {
        this.setState({ submitted: true });
      }
    } catch {
      // Silently fail — don't create error loops
      console.warn("[ErrorBoundary] Failed to auto-submit crash to error log");
    }
  }

  extractComponentName(componentStack?: string | null): string {
    if (!componentStack) return "Unknown";
    // Extract first component name from stack like "\n    at ComponentName (url)"
    const match = componentStack.match(/at\s+(\w+)/);
    return match?.[1] || "Unknown";
  }

  handleCopy = async () => {
    const errorText = `${this.state.error?.name}: ${this.state.error?.message}\n\nStack:\n${this.state.error?.stack || "N/A"}\n\nComponent Stack:\n${this.state.errorInfo?.componentStack || "N/A"}\n\nURL: ${window.location.href}\nTimestamp: ${new Date().toISOString()}`;
    try {
      await navigator.clipboard.writeText(errorText);
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    } catch {
      // Fallback
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen p-8 bg-background text-foreground">
          <div className="flex flex-col items-center w-full max-w-2xl p-8 space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
              <AlertTriangle size={32} className="text-red-400" />
            </div>

            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold">Component Crash Detected</h2>
              <p className="text-sm text-muted-foreground">
                A React component has crashed. The error has been{" "}
                {this.state.submitted ? (
                  <span className="text-green-400 font-medium">automatically logged to AEGIS-1</span>
                ) : (
                  <span className="text-amber-400">being submitted to AEGIS-1...</span>
                )}
              </p>
            </div>

            <div className="w-full space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Error Details</span>
                <button
                  onClick={this.handleCopy}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded"
                >
                  {this.state.copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                  {this.state.copied ? "Copied" : "Copy Error"}
                </button>
              </div>
              <div className="p-4 w-full rounded-lg bg-red-500/5 border border-red-500/20 overflow-auto max-h-60">
                <pre className="text-xs font-mono text-red-300 whitespace-pre-wrap">
                  {this.state.error?.stack}
                </pre>
              </div>
            </div>

            {this.state.errorInfo?.componentStack && (
              <div className="w-full space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Component Stack</span>
                <div className="p-4 w-full rounded-lg bg-purple-500/5 border border-purple-500/20 overflow-auto max-h-40">
                  <pre className="text-xs font-mono text-purple-300 whitespace-pre-wrap">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => { window.location.href = "/"; }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm",
                  "bg-white/5 border border-white/10 text-foreground",
                  "hover:bg-white/10 cursor-pointer transition-colors"
                )}
              >
                <ArrowLeft size={16} />
                Dashboard
              </button>
              <a
                href="/errors"
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm",
                  "bg-purple-500/10 border border-purple-500/30 text-purple-400",
                  "hover:bg-purple-500/20 cursor-pointer transition-colors"
                )}
              >
                <Bug size={16} />
                View Error Log
              </a>
              <button
                onClick={() => window.location.reload()}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm",
                  "bg-primary text-primary-foreground",
                  "hover:opacity-90 cursor-pointer transition-colors"
                )}
              >
                <RotateCcw size={16} />
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
