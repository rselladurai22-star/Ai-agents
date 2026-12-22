"use client";
import { Component, type ReactNode } from "react";

/** Shows a message when something can't be drawn, instead of losing the whole page. */
export class Guard extends Component<{ children: ReactNode; message: string }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? <p className="note">{this.props.message}</p> : this.props.children; }
}
