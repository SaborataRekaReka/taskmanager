// types/Page.ts
export interface PageParams {
  shareableLink: string;
}

export interface SearchParams {
  [key: string]: string | string[] | undefined;
}

export interface PageProps {
  params: Promise<PageParams>;
  searchParams?: Promise<SearchParams>;
}
