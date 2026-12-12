export type NullableKeys<T> = {
  [K in keyof T]-?: null extends T[K] ? K : never;
}[keyof T];

export type NullToOptional<T> = {
  [K in keyof T as K extends NullableKeys<T> ? never : K]: T[K];
} & {
  [K in NullableKeys<T>]?: Exclude<T[K], null>;
};

export type Simplify<T> = { [K in keyof T]: T[K] } & {};

export type OptionalNullable<T> = Simplify<NullToOptional<T>>;

export type Nullable<T> = {
  [K in keyof T]-?: undefined extends T[K] ? Exclude<T[K], undefined> | null : T[K];
};
