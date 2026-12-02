import { Component } from 'react'

// Catches render-time errors anywhere below it so a single bad component
// shows a friendly message instead of a blank screen.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="min-h-dvh flex items-center justify-center p-6 text-center" role="alert">
          <div className="max-w-sm">
            <h1 className="text-2xl text-gold mb-3">Something went wrong</h1>
            <p className="text-parchment mb-6">
              This screen could not be shown. Reloading usually fixes it, and anything already saved stays saved.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-11 rounded bg-gold text-ink font-semibold px-5 py-2 hover:bg-gold-bright"
              >
                Reload
              </button>
              <a
                href="/"
                className="inline-flex min-h-11 items-center rounded border border-line-strong px-5 py-2 text-parchment hover:border-gold"
              >
                Back to the start
              </a>
            </div>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
