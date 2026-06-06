export const DefaultSectionType = {
  NORMAL: "default.normal"
} as const;

export type DefaultSectionTypeValue = typeof DefaultSectionType[keyof typeof DefaultSectionType];

export interface SectionModelOptions {
  start?: number;
  end?: number;
  type?: string;
  type_?: string;
  video?: string | null;
  skipAnimations?: boolean;
  skip_animations?: boolean;
  partialMovieFiles?: readonly (string | null)[];
  partial_movie_files?: readonly (string | null)[];
}

export interface SectionDictionary {
  name: string;
  type: string;
  video: string;
  [metadata: string]: unknown;
}

export class Section {
  name: string;
  start: number;
  end?: number;
  skipAnimations: boolean;
  declare readonly type_: string;
  declare video: string | null;
  declare readonly partialMovieFiles: (string | null)[];

  constructor(type: string, video: string | null, name: string, skipAnimations: boolean, options?: Omit<SectionModelOptions, "type" | "type_" | "video" | "skipAnimations" | "skip_animations">);
  constructor(name: string, options?: SectionModelOptions);
  constructor(
    typeOrName: string,
    videoOrOptions: string | null | SectionModelOptions = {},
    name = typeOrName,
    skipAnimations = false,
    timelineOptions: Omit<SectionModelOptions, "type" | "type_" | "video" | "skipAnimations" | "skip_animations"> = {}
  ) {
    const compact = typeof videoOrOptions === "object" && videoOrOptions !== null;
    const options: SectionModelOptions = compact ? videoOrOptions : timelineOptions;
    this.name = compact ? typeOrName : name;
    this.start = options.start ?? 0;
    if (options.end !== undefined) this.end = options.end;
    this.skipAnimations = compact ? options.skipAnimations ?? options.skip_animations ?? false : skipAnimations;
    const type = compact ? options.type ?? options.type_ ?? DefaultSectionType.NORMAL : typeOrName;
    const video = compact ? options.video ?? null : videoOrOptions;
    const partialMovieFiles = [...(options.partialMovieFiles ?? options.partial_movie_files ?? [])];

    Object.defineProperties(this, {
      type_: { value: type, writable: true, enumerable: false },
      video: { value: video, writable: true, enumerable: false },
      partialMovieFiles: { value: partialMovieFiles, writable: false, enumerable: false }
    });
  }

  get skip_animations(): boolean {
    return this.skipAnimations;
  }

  set skip_animations(value: boolean) {
    this.skipAnimations = value;
  }

  get partial_movie_files(): (string | null)[] {
    return this.partialMovieFiles;
  }

  isEmpty(): boolean {
    return this.partialMovieFiles.length === 0;
  }

  is_empty(): boolean {
    return this.isEmpty();
  }

  getCleanPartialMovieFiles(): string[] {
    return this.partialMovieFiles.filter((value): value is string => value !== null);
  }

  get_clean_partial_movie_files(): string[] {
    return this.getCleanPartialMovieFiles();
  }

  getDict(metadata: Record<string, unknown> = {}): SectionDictionary {
    if (this.video === null) throw new Error(`Section '${this.name}' cannot be exported as a dictionary because it has no video assigned.`);
    return { name: this.name, type: this.type_, video: this.video, ...metadata };
  }

  get_dict(metadata: Record<string, unknown> = {}): SectionDictionary {
    return this.getDict(metadata);
  }

  copy(options: SectionModelOptions = {}): Section {
    return new Section(this.name, {
      start: options.start ?? this.start,
      ...(options.end !== undefined ? { end: options.end } : this.end !== undefined ? { end: this.end } : {}),
      type: options.type ?? options.type_ ?? this.type_,
      video: options.video !== undefined ? options.video : this.video,
      skipAnimations: options.skipAnimations ?? options.skip_animations ?? this.skipAnimations,
      partialMovieFiles: options.partialMovieFiles ?? options.partial_movie_files ?? this.partialMovieFiles
    });
  }
}
