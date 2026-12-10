// An in-memory stand-in for the parts of expo-file-system the app uses: `File`, `Directory`,
// `Paths.document` and `Paths.cache`. Tests swap it in with:
//
//     jest.mock('expo-file-system', () =>
//         jest.requireActual<typeof FakeFileSystem>('~/tests/helpers/fakeFileSystem'),
//     );
//
// and call `resetFakeFileSystem()` before each test.

type Entry = { kind: 'file'; content: string } | { kind: 'directory' };
type UriPart = string | File | Directory;

const FILE_SCHEME = 'file://';

/** The app's document directory, which the app's own files are saved in. */
export const FAKE_DOCUMENT_URI = 'file:///data/documents';
/** The app's cache directory, where the document scanner leaves the page images it takes. */
export const FAKE_CACHE_URI = 'file:///data/cache';

const entries = new Map<string, Entry>();

// Joins the parts into one path, resolving "." and "..", with no trailing slash.
const toPath = (parts: UriPart[]): string => {
    const joined = parts.map(part => (typeof part === 'string' ? part : part.uri)).join('/');
    const segments: string[] = [];
    for (const segment of joined.slice(FILE_SCHEME.length).split('/')) {
        if (segment === '..') {
            segments.pop();
        } else if (segment !== '' && segment !== '.') {
            segments.push(segment);
        }
    }
    return `${FILE_SCHEME}/${segments.join('/')}`;
};

const parentPath = (path: string): string => path.slice(0, path.lastIndexOf('/'));

// The file system's root, which always exists: the parent of a top-level path like "file:///data".
const ROOT_PATH = FILE_SCHEME;

const isDirectory = (path: string): boolean =>
    path === ROOT_PATH || entries.get(path)?.kind === 'directory';

const createDirectory = (path: string, hasIntermediates: boolean): void => {
    if (entries.has(path)) {
        throw new Error(`Already exists: ${path}`);
    }
    const parent = parentPath(path);
    if (!isDirectory(parent)) {
        if (!hasIntermediates) {
            throw new Error(`No directory for ${path}`);
        }
        createDirectory(parent, true);
    }
    entries.set(path, { kind: 'directory' });
};

const writeFile = (path: string, content: string): void => {
    if (!isDirectory(parentPath(path))) {
        throw new Error(`No directory for ${path}`);
    }
    entries.set(path, { kind: 'file', content });
};

const readFile = (path: string): string => {
    const entry = entries.get(path);
    if (entry?.kind !== 'file') {
        throw new Error(`No file at ${path}`);
    }
    return entry.content;
};

// Settles like the real async methods: a failure rejects rather than throwing.
const settle = <T>(action: () => T): Promise<T> =>
    new Promise<T>(resolve => {
        resolve(action());
    });

export class File {
    readonly uri: string;

    constructor(...uris: UriPart[]) {
        this.uri = toPath(uris);
    }

    get exists(): boolean {
        return entries.get(this.uri)?.kind === 'file';
    }

    get extension(): string {
        const name = this.uri.slice(this.uri.lastIndexOf('/') + 1);
        const dot = name.lastIndexOf('.');
        return dot > 0 ? name.slice(dot) : '';
    }

    text(): Promise<string> {
        return settle(() => readFile(this.uri));
    }

    write(content: string): Promise<void> {
        return settle(() => {
            writeFile(this.uri, content);
        });
    }

    copy(destination: File): Promise<void> {
        return settle(() => {
            writeFile(destination.uri, readFile(this.uri));
        });
    }
}

export class Directory {
    readonly uri: string;
    private readonly path: string;

    constructor(...uris: UriPart[]) {
        this.path = toPath(uris);
        this.uri = `${this.path}/`;
    }

    get exists(): boolean {
        return isDirectory(this.path);
    }

    create(options: { intermediates?: boolean } = {}): void {
        createDirectory(this.path, options.intermediates ?? false);
    }

    delete(): void {
        if (!this.exists) {
            throw new Error(`No directory at ${this.path}`);
        }
        for (const path of entries.keys()) {
            if (path === this.path || path.startsWith(`${this.path}/`)) {
                entries.delete(path);
            }
        }
    }

    list(): (Directory | File)[] {
        if (!this.exists) {
            throw new Error(`No directory at ${this.path}`);
        }
        return [...entries]
            .filter(([path]) => parentPath(path) === this.path)
            .map(([path, entry]) => (entry.kind === 'directory' ? new Directory(path) : new File(path)));
    }
}

export const Paths = {
    get document(): Directory {
        return new Directory(FAKE_DOCUMENT_URI);
    },
    get cache(): Directory {
        return new Directory(FAKE_CACHE_URI);
    },
};

/** Empties the file system, leaving the app's document and cache directories. */
export const resetFakeFileSystem = (): void => {
    entries.clear();
    createDirectory(FAKE_DOCUMENT_URI, true);
    createDirectory(FAKE_CACHE_URI, true);
};

/** Puts a file at `uri`, creating its directories. */
export const addFakeFile = (uri: string, content: string): void => {
    const path = toPath([uri]);
    const parent = parentPath(path);
    if (!isDirectory(parent)) {
        createDirectory(parent, true);
    }
    writeFile(path, content);
};

export const readFakeFile = (uri: string): string => readFile(toPath([uri]));

/** The URI of every file, in any directory. */
export const fakeFileUris = (): string[] =>
    [...entries].filter(([, entry]) => entry.kind === 'file').map(([path]) => path);
