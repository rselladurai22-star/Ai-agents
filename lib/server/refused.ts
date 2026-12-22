/** A request we turn down on purpose. The message is shown to the learner. */
export class Refused extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
