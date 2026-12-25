export type TNotifier = {
  // Tells the admins. Never throws: a lost message must not stop a run.
  alert(message: {
    title: string;
    message: string;
    url: string;
  }): Promise<void>;
};
