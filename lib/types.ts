export interface Memory {
  id: string;
  provinceId: string;
  provinceName: string;
  title: string;
  detail: string;
  date: string;
  imageIds: string[]; // references to IndexedDB, max 5
  createdAt: string;
}
