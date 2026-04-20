export {};

declare global {
  interface OmniDesktopPickedFile {
    canceled: boolean;
    relativePath?: string;
    absolutePath?: string;
  }

  interface Window {
    omniDesktop?: {
      pickDesktopFile: () => Promise<OmniDesktopPickedFile>;
      readDesktopFile: (desktopRelativePath: string) => Promise<{
        path: string;
        size: number;
        content: string;
      }>;
    };
  }
}
