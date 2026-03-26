export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type Optional<T> = T | undefined;

export type RequireAllOrNone<T> = T | { [K in keyof T]?: never };

export type Nullable<T> = {
  [K in keyof T]: T[K] | null;
};
