export interface PaginationProps {
  label?: string;
  page: number;
  pageSize: number;
  totalItems: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}
