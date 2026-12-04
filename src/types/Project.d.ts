export interface Project {
	name: string;
	description: string;
	url: string;
	image: string;
}

/** Satu kategori di halaman /projects/ (mis. Network, Python, Web, Kuliah). */
export interface ProjectCategory {
	category: string;
	projects: Project[];
}
