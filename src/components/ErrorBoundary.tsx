import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  areaLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Error inesperado de renderizado",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary:${this.props.areaLabel ?? "App"}]`, error, info);
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#09090b] p-2 text-zinc-200">
          <div className="max-w-sm border border-white/[0.08] bg-[#121215] p-2 rounded">
            <div className="flex items-center gap-1.5 text-[#f97316] font-semibold text-xs mb-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Error en {this.props.areaLabel ?? "la aplicación"}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 break-words mb-2">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center gap-1 h-7 px-2 rounded bg-[#f97316] hover:bg-orange-600 text-zinc-950 font-medium text-[11px] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Recuperar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
