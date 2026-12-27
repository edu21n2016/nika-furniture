import { Component, type ReactNode } from 'react'
import { ErrorState } from './States'

/** Without this, one fault in one part leaves the visitor with an empty white page. */
export class CrashGuard extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <div className="container-site pb-14 pt-[100px] lg:pb-[70px] lg:pt-[116px]">
        <ErrorState />
      </div>
    )
  }
}
