interface MessageProps<T> {
  data: T;
  sourcePage: string;
  destinationPage: string;
}

export class Message<T = string> {
  public readonly data: T;
  public readonly sourcePage: string;
  public readonly destinationPage: string;

  constructor({ data, sourcePage, destinationPage }: MessageProps<T>) {
    this.data = data;
    this.sourcePage = sourcePage;
    this.destinationPage = destinationPage;
  }

  public toString(): string {
    return `${this.sourcePage} -> ${this.destinationPage}: ${this.data}`;
  }

  static create<T>({ data, sourcePage, destinationPage }: MessageProps<T>): Message<T> {
    return new Message({
      data,
      sourcePage,
      destinationPage,
    });
  }
}
