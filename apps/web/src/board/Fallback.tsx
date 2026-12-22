import { Component, type ReactNode } from 'react'

/** Mô hình tải lỗi thì hiện khối thay thế, bàn vẫn dùng được (BR-12). */
export class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('Không tải được mô hình, dùng khối thay thế', error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
