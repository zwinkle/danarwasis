export interface PageHeader {
	title: string;
	tagline?: string | null;
	description?: string | null;
	seoTitle?: string | null;
	seoDescription?: string | null;
}

export interface PageHeaders {
	blog: PageHeader;
	portfolio: PageHeader;
	projects: PageHeader;
}

/** Sumber: `src/data/headers.yml` (diedit lewat Pages CMS). */
export type { PageHeader as PageHeaderData };
